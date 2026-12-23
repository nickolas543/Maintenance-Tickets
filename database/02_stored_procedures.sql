-- Every write goes through these procedures, so a ticket change and its history row
-- are always committed (or rolled back) together.
--
-- Business errors use SQLSTATE 45000 with these error numbers:
--   50001 ticket not found          50004 operator not found
--   50002 invalid transition        50005 required value missing
--   50003 diagnosis required        50006 ticket already resolved

DROP PROCEDURE IF EXISTS sp_create_ticket;
DROP PROCEDURE IF EXISTS sp_transition_ticket;
DROP PROCEDURE IF EXISTS sp_add_ticket_comment;
DROP PROCEDURE IF EXISTS sp_assign_ticket;

DELIMITER $$

CREATE PROCEDURE sp_create_ticket(
    IN p_title       VARCHAR(120),
    IN p_asset_code  VARCHAR(30),
    IN p_description VARCHAR(1000),
    IN p_actor_name  VARCHAR(80)
)
BEGIN
    DECLARE v_ticket_id INT UNSIGNED;

    DECLARE EXIT HANDLER FOR SQLEXCEPTION
    BEGIN
        ROLLBACK;
        RESIGNAL;
    END;

    IF COALESCE(TRIM(p_title), '') = ''
        OR COALESCE(TRIM(p_asset_code), '') = ''
        OR COALESCE(TRIM(p_description), '') = ''
        OR COALESCE(TRIM(p_actor_name), '') = '' THEN
        SIGNAL SQLSTATE '45000'
            SET MYSQL_ERRNO = 50005,
                MESSAGE_TEXT = 'Title, asset code, description and actor are required.';
    END IF;

    START TRANSACTION;

    INSERT INTO tickets (title, asset_code, description)
    VALUES (TRIM(p_title), UPPER(TRIM(p_asset_code)), TRIM(p_description));

    SET v_ticket_id = LAST_INSERT_ID();

    INSERT INTO ticket_history (ticket_id, event_type, to_status, actor_name)
    VALUES (v_ticket_id, 'CREATED', 'PENDING', TRIM(p_actor_name));

    COMMIT;

    SELECT v_ticket_id AS id;
END$$

CREATE PROCEDURE sp_transition_ticket(
    IN p_ticket_id  INT UNSIGNED,
    IN p_new_status VARCHAR(20),
    IN p_diagnosis  VARCHAR(1000),
    IN p_comment    VARCHAR(1000),
    IN p_actor_name VARCHAR(80)
)
BEGIN
    DECLARE v_current_status VARCHAR(20) DEFAULT NULL;
    DECLARE v_diagnosis VARCHAR(1000) DEFAULT NULLIF(TRIM(p_diagnosis), '');
    DECLARE v_comment VARCHAR(1000) DEFAULT NULLIF(TRIM(p_comment), '');
    DECLARE v_now DATETIME(3) DEFAULT UTC_TIMESTAMP(3);

    DECLARE EXIT HANDLER FOR SQLEXCEPTION
    BEGIN
        ROLLBACK;
        RESIGNAL;
    END;

    IF COALESCE(TRIM(p_new_status), '') = '' OR COALESCE(TRIM(p_actor_name), '') = '' THEN
        SIGNAL SQLSTATE '45000'
            SET MYSQL_ERRNO = 50005, MESSAGE_TEXT = 'New status and actor are required.';
    END IF;

    START TRANSACTION;

    -- The row lock serializes concurrent transitions: the second one sees the updated status.
    SELECT status INTO v_current_status
    FROM tickets
    WHERE id = p_ticket_id
    FOR UPDATE;

    IF v_current_status IS NULL THEN
        SIGNAL SQLSTATE '45000'
            SET MYSQL_ERRNO = 50001, MESSAGE_TEXT = 'Ticket not found.';
    END IF;

    IF NOT (
        (v_current_status = 'PENDING' AND p_new_status = 'IN_PROGRESS')
        OR (v_current_status = 'IN_PROGRESS' AND p_new_status = 'RESOLVED')
    ) THEN
        SIGNAL SQLSTATE '45000'
            SET MYSQL_ERRNO = 50002, MESSAGE_TEXT = 'Invalid status transition.';
    END IF;

    IF p_new_status = 'RESOLVED' AND v_diagnosis IS NULL THEN
        SIGNAL SQLSTATE '45000'
            SET MYSQL_ERRNO = 50003, MESSAGE_TEXT = 'A diagnosis is required to resolve a ticket.';
    END IF;

    IF p_new_status = 'RESOLVED' THEN
        UPDATE tickets
        SET status = 'RESOLVED', diagnosis = v_diagnosis, resolved_at = v_now, updated_at = v_now
        WHERE id = p_ticket_id;

        SET v_comment = COALESCE(v_comment, v_diagnosis);
    ELSE
        UPDATE tickets
        SET status = p_new_status, updated_at = v_now
        WHERE id = p_ticket_id;
    END IF;

    INSERT INTO ticket_history (ticket_id, event_type, from_status, to_status, comment, actor_name, created_at)
    VALUES (p_ticket_id, 'STATUS_CHANGED', v_current_status, p_new_status, v_comment, TRIM(p_actor_name), v_now);

    COMMIT;
END$$

CREATE PROCEDURE sp_add_ticket_comment(
    IN p_ticket_id  INT UNSIGNED,
    IN p_comment    VARCHAR(1000),
    IN p_actor_name VARCHAR(80)
)
BEGIN
    IF COALESCE(TRIM(p_comment), '') = '' OR COALESCE(TRIM(p_actor_name), '') = '' THEN
        SIGNAL SQLSTATE '45000'
            SET MYSQL_ERRNO = 50005, MESSAGE_TEXT = 'Comment and actor are required.';
    END IF;

    IF NOT EXISTS (SELECT 1 FROM tickets WHERE id = p_ticket_id) THEN
        SIGNAL SQLSTATE '45000'
            SET MYSQL_ERRNO = 50001, MESSAGE_TEXT = 'Ticket not found.';
    END IF;

    INSERT INTO ticket_history (ticket_id, event_type, comment, actor_name)
    VALUES (p_ticket_id, 'COMMENTED', TRIM(p_comment), TRIM(p_actor_name));
END$$

CREATE PROCEDURE sp_assign_ticket(
    IN p_ticket_id   INT UNSIGNED,
    IN p_operator_id INT UNSIGNED,
    IN p_actor_name  VARCHAR(80)
)
BEGIN
    DECLARE v_current_status VARCHAR(20) DEFAULT NULL;
    DECLARE v_operator_name VARCHAR(80) DEFAULT NULL;

    DECLARE EXIT HANDLER FOR SQLEXCEPTION
    BEGIN
        ROLLBACK;
        RESIGNAL;
    END;

    IF COALESCE(TRIM(p_actor_name), '') = '' THEN
        SIGNAL SQLSTATE '45000'
            SET MYSQL_ERRNO = 50005, MESSAGE_TEXT = 'Actor is required.';
    END IF;

    START TRANSACTION;

    SELECT status INTO v_current_status
    FROM tickets
    WHERE id = p_ticket_id
    FOR UPDATE;

    IF v_current_status IS NULL THEN
        SIGNAL SQLSTATE '45000'
            SET MYSQL_ERRNO = 50001, MESSAGE_TEXT = 'Ticket not found.';
    END IF;

    IF v_current_status = 'RESOLVED' THEN
        SIGNAL SQLSTATE '45000'
            SET MYSQL_ERRNO = 50006, MESSAGE_TEXT = 'A resolved ticket cannot be reassigned.';
    END IF;

    SELECT full_name INTO v_operator_name
    FROM operators
    WHERE id = p_operator_id;

    IF v_operator_name IS NULL THEN
        SIGNAL SQLSTATE '45000'
            SET MYSQL_ERRNO = 50004, MESSAGE_TEXT = 'Operator not found.';
    END IF;

    UPDATE tickets
    SET assigned_operator_id = p_operator_id, updated_at = UTC_TIMESTAMP(3)
    WHERE id = p_ticket_id;

    INSERT INTO ticket_history (ticket_id, event_type, comment, actor_name)
    VALUES (p_ticket_id, 'ASSIGNED', CONCAT('Assigned to ', v_operator_name), TRIM(p_actor_name));

    COMMIT;
END$$

DELIMITER ;
