#!/usr/bin/env bash
# Runs the database scripts in a throwaway schema and checks every business rule.
# Usage: MYSQL_ADMIN_CNF=/path/to/admin.cnf ./stored_procedures_test.sh
set -euo pipefail

here="$(cd "$(dirname "$0")" && pwd)"
schema="maintenance_tickets_test"
passed=0
failed=0

admin() { mysql --defaults-extra-file="$MYSQL_ADMIN_CNF" -N -B "$@"; }
sql() { admin "$schema" -e "$1" 2>&1 | tr -d '\r' || true; }

check() { # name, expected text, actual text
    if [[ "$3" == *"$2"* ]]; then
        passed=$((passed + 1)); echo "PASS  $1"
    else
        failed=$((failed + 1)); echo "FAIL  $1 | expected: $2 | actual: $3"
    fi
}

admin -e "DROP DATABASE IF EXISTS $schema; CREATE DATABASE $schema"
trap 'admin -e "DROP DATABASE IF EXISTS $schema"' EXIT
for script in 01_schema 02_stored_procedures 03_seed; do
    admin "$schema" < "$here/../$script.sql"
done

count_history="SELECT CONCAT('rows=', COUNT(*)) FROM ticket_history WHERE ticket_id = 1001"

check "create returns the id" "1001" "$(sql "CALL sp_create_ticket('ATM down', 'atm-0451', 'No response', 'Ana')")"
check "create normalizes the asset and starts pending" "ATM-0451 PENDING" "$(sql "SELECT CONCAT(asset_code, ' ', status) FROM tickets WHERE id = 1001")"
check "create writes history" "rows=1" "$(sql "$count_history")"
check "create rejects blank title" "ERROR 50005" "$(sql "CALL sp_create_ticket('  ', 'A', 'B', 'Ana')")"
check "pending to resolved is rejected" "ERROR 50002" "$(sql "CALL sp_transition_ticket(1001, 'RESOLVED', 'Fixed', NULL, 'Op')")"
check "unknown status is rejected" "ERROR 50002" "$(sql "CALL sp_transition_ticket(1001, 'CLOSED', NULL, NULL, 'Op')")"
check "rejected transitions leave no history" "rows=1" "$(sql "$count_history")"
check "unknown ticket is rejected" "ERROR 50001" "$(sql "CALL sp_transition_ticket(9999, 'IN_PROGRESS', NULL, NULL, 'Op')")"
sql "CALL sp_assign_ticket(1001, 1, 'Op')" > /dev/null
check "assignment is stored" "operator=1" "$(sql "SELECT CONCAT('operator=', assigned_operator_id) FROM tickets WHERE id = 1001")"
check "unknown operator is rejected" "ERROR 50004" "$(sql "CALL sp_assign_ticket(1001, 999, 'Op')")"
sql "CALL sp_transition_ticket(1001, 'IN_PROGRESS', NULL, 'On my way', 'Op')" > /dev/null
check "pending to in progress works" "IN_PROGRESS" "$(sql "SELECT status FROM tickets WHERE id = 1001")"
check "resolving without diagnosis is rejected" "ERROR 50003" "$(sql "CALL sp_transition_ticket(1001, 'RESOLVED', '  ', NULL, 'Op')")"
sql "CALL sp_add_ticket_comment(1001, 'Waiting for a spare part', 'Op')" > /dev/null
sql "CALL sp_transition_ticket(1001, 'RESOLVED', 'Faulty card reader', NULL, 'Op')" > /dev/null
check "in progress to resolved works" "RESOLVED Faulty card reader" "$(sql "SELECT CONCAT(status, ' ', diagnosis) FROM tickets WHERE id = 1001 AND resolved_at IS NOT NULL")"
check "resolved is final" "ERROR 50002" "$(sql "CALL sp_transition_ticket(1001, 'IN_PROGRESS', NULL, NULL, 'Op')")"
check "resolved cannot be reassigned" "ERROR 50006" "$(sql "CALL sp_assign_ticket(1001, 2, 'Op')")"
check "history is complete and ordered" "CREATED,ASSIGNED,STATUS_CHANGED,COMMENTED,STATUS_CHANGED" "$(sql "SELECT GROUP_CONCAT(event_type ORDER BY id) FROM ticket_history WHERE ticket_id = 1001")"
check "history needs an existing ticket" "ERROR 1452" "$(sql "INSERT INTO ticket_history (ticket_id, event_type, actor_name) VALUES (9999, 'COMMENTED', 'Op')")"
check "a ticket with history cannot be deleted" "ERROR 1451" "$(sql "DELETE FROM tickets WHERE id = 1001")"
check "table rejects resolved without diagnosis" "ERROR 3819" "$(sql "INSERT INTO tickets (title, asset_code, description, status) VALUES ('T', 'A', 'D', 'RESOLVED')")"

# Two operators start the same ticket at once: exactly one must succeed.
sql "CALL sp_create_ticket('Race', 'ATM-1', 'Concurrent change', 'Ana')" > /dev/null
race_id="$(sql "SELECT MAX(id) FROM tickets")"
race_dir="$(mktemp -d)"
for i in 1 2; do
    sql "CALL sp_transition_ticket($race_id, 'IN_PROGRESS', NULL, NULL, 'Op$i')" > "$race_dir/$i" &
done
wait
check "concurrent change: one is rejected" "errors=1" "errors=$(cat "$race_dir"/* | grep -c 'ERROR 50002' || true)"
check "concurrent change: one history row" "rows=1" "$(sql "SELECT CONCAT('rows=', COUNT(*)) FROM ticket_history WHERE ticket_id = $race_id AND event_type = 'STATUS_CHANGED'")"
rm -r "$race_dir"

echo "passed=$passed failed=$failed"
[[ $failed -eq 0 ]]
