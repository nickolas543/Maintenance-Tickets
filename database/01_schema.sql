-- Maintenance ticket schema (MySQL 8.0.16+; CHECK constraints are ignored by older versions).
-- Run against an existing, empty database. All timestamps are stored in UTC.

CREATE TABLE operators (
    id         INT UNSIGNED NOT NULL AUTO_INCREMENT,
    full_name  VARCHAR(80)  NOT NULL,
    created_at DATETIME(3)  NOT NULL DEFAULT (UTC_TIMESTAMP(3)),
    PRIMARY KEY (id),
    UNIQUE KEY uq_operators_full_name (full_name)
) ENGINE = InnoDB;

CREATE TABLE tickets (
    id                   INT UNSIGNED  NOT NULL AUTO_INCREMENT,
    title                VARCHAR(120)  NOT NULL,
    asset_code           VARCHAR(30)   NOT NULL,
    description          VARCHAR(1000) NOT NULL,
    status               ENUM ('PENDING', 'IN_PROGRESS', 'RESOLVED') NOT NULL DEFAULT 'PENDING',
    diagnosis            VARCHAR(1000) NULL,
    assigned_operator_id INT UNSIGNED  NULL,
    created_at           DATETIME(3)   NOT NULL DEFAULT (UTC_TIMESTAMP(3)),
    updated_at           DATETIME(3)   NOT NULL DEFAULT (UTC_TIMESTAMP(3)),
    resolved_at          DATETIME(3)   NULL,
    PRIMARY KEY (id),
    KEY ix_tickets_status_created_at (status, created_at),
    KEY ix_tickets_created_at (created_at),
    CONSTRAINT fk_tickets_operator
        FOREIGN KEY (assigned_operator_id) REFERENCES operators (id)
        ON DELETE RESTRICT ON UPDATE RESTRICT,
    -- Last line of defense: a resolved ticket always has a diagnosis and a resolution date.
    CONSTRAINT ck_tickets_resolved_requires_diagnosis
        CHECK (status <> 'RESOLVED' OR (diagnosis IS NOT NULL AND resolved_at IS NOT NULL))
) ENGINE = InnoDB AUTO_INCREMENT = 1001;

CREATE TABLE ticket_history (
    id          BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    ticket_id   INT UNSIGNED    NOT NULL,
    event_type  ENUM ('CREATED', 'STATUS_CHANGED', 'COMMENTED', 'ASSIGNED') NOT NULL,
    from_status ENUM ('PENDING', 'IN_PROGRESS', 'RESOLVED') NULL,
    to_status   ENUM ('PENDING', 'IN_PROGRESS', 'RESOLVED') NULL,
    comment     VARCHAR(1000)   NULL,
    actor_name  VARCHAR(80)     NOT NULL,
    created_at  DATETIME(3)     NOT NULL DEFAULT (UTC_TIMESTAMP(3)),
    PRIMARY KEY (id),
    KEY ix_ticket_history_ticket (ticket_id, id),
    -- RESTRICT keeps the audit trail: a ticket with history cannot be deleted.
    CONSTRAINT fk_ticket_history_ticket
        FOREIGN KEY (ticket_id) REFERENCES tickets (id)
        ON DELETE RESTRICT ON UPDATE RESTRICT,
    CONSTRAINT ck_ticket_history_status_change
        CHECK (event_type <> 'STATUS_CHANGED' OR (from_status IS NOT NULL AND to_status IS NOT NULL))
) ENGINE = InnoDB;
