#!/usr/bin/env bash
# End-to-end check against a running API. It creates tickets, so point it at a test database.
# Usage: ./api_smoke_test.sh http://localhost:5080
set -uo pipefail

base="${1:?Pass the API base URL}"
passed=0
failed=0

request() { # method, path, [json body] -> body followed by the status code
    # The body goes through stdin because Windows re-encodes non-ASCII command arguments.
    printf "%s" "${3:-}" | curl -s -m 10 -X "$1" "$base$2" -H "Content-Type: application/json" \
        ${3:+--data-binary @-} -w " HTTP:%{http_code}"
}

check() { # name, actual response, expected fragments...
    local name="$1" actual="$2"; shift 2
    for expected in "$@"; do
        if [[ "$actual" != *"$expected"* ]]; then
            failed=$((failed + 1)); echo "FAIL  $name | expected: $expected | actual: $actual"; return
        fi
    done
    passed=$((passed + 1)); echo "PASS  $name"
}

created="$(request POST /api/tickets '{"title":"Cajero sin señal","assetCode":"atm-0451","description":"Pantalla negra","actorName":"Ana"}')"
check "create" "$created" HTTP:201 '"status":"PENDING"' '"assetCode":"ATM-0451"' 'señal' 'Z"'
id="$(sed -E 's/.*"id":([0-9]+).*/\1/' <<< "$created")"
t="/api/tickets/$id"

check "missing fields" "$(request POST /api/tickets '{}')" HTTP:400 Title AssetCode
check "blank title" "$(request POST /api/tickets '{"title":"  ","assetCode":"A","description":"D","actorName":"Ana"}')" HTTP:400 Title
check "title too long" "$(request POST /api/tickets "{\"title\":\"$(printf 'x%.0s' {1..121})\",\"assetCode\":\"A\",\"description\":\"D\",\"actorName\":\"Ana\"}")" HTTP:400 Title
check "malformed JSON" "$(request POST /api/tickets '{oops')" HTTP:400
check "pending to resolved" "$(request POST "$t/transitions" '{"newStatus":"RESOLVED","diagnosis":"x","actorName":"Op"}')" HTTP:409 INVALID_TRANSITION
check "unknown status" "$(request POST "$t/transitions" '{"newStatus":"CLOSED","actorName":"Op"}')" HTTP:400
check "numeric status" "$(request POST "$t/transitions" '{"newStatus":1,"actorName":"Op"}')" HTTP:400
check "assign" "$(request PUT "$t/assignment" '{"operatorId":1,"actorName":"Op"}')" HTTP:200 '"assignedOperator":{"id":1'
check "assign unknown operator" "$(request PUT "$t/assignment" '{"operatorId":999,"actorName":"Op"}')" HTTP:404 OPERATOR_NOT_FOUND
check "start work" "$(request POST "$t/transitions" '{"newStatus":"IN_PROGRESS","actorName":"Op"}')" HTTP:200 '"status":"IN_PROGRESS"'
check "resolve without diagnosis" "$(request POST "$t/transitions" '{"newStatus":"RESOLVED","actorName":"Op"}')" HTTP:422 DIAGNOSIS_REQUIRED
check "comment" "$(request POST "$t/comments" '{"comment":"Waiting for a part","actorName":"Op"}')" HTTP:204
check "comment on unknown ticket" "$(request POST /api/tickets/999999/comments '{"comment":"x","actorName":"Op"}')" HTTP:404 TICKET_NOT_FOUND
check "resolve" "$(request POST "$t/transitions" '{"newStatus":"RESOLVED","diagnosis":"Loose cable","actorName":"Op"}')" HTTP:200 '"status":"RESOLVED"' 'Loose cable'
check "reassign resolved" "$(request PUT "$t/assignment" '{"operatorId":2,"actorName":"Op"}')" HTTP:409 TICKET_ALREADY_RESOLVED
check "history" "$(request GET "$t/history")" HTTP:200 CREATED ASSIGNED COMMENTED '"fromStatus":"IN_PROGRESS","toStatus":"RESOLVED"'
check "get unknown ticket" "$(request GET /api/tickets/999999)" HTTP:404 TICKET_NOT_FOUND
check "negative id" "$(request GET /api/tickets/-5)" HTTP:404
check "filter includes" "$(request GET '/api/tickets?status=RESOLVED&from=2020-01-01T00:00:00Z')" HTTP:200 "\"id\":$id"
check "filter by status excludes" "$(request GET '/api/tickets?status=IN_PROGRESS')" '[] HTTP:200'
check "filter by date excludes" "$(request GET '/api/tickets?to=2020-01-01T00:00:00Z')" '[] HTTP:200'
check "bad status filter" "$(request GET '/api/tickets?status=nope')" HTTP:400
check "bad date filter" "$(request GET '/api/tickets?from=nope')" HTTP:400
check "reversed dates" "$(request GET '/api/tickets?from=2026-02-01T00:00:00Z&to=2026-01-01T00:00:00Z')" HTTP:400
check "operators" "$(request GET /api/operators)" HTTP:200 fullName
check "health" "$(request GET /health)" HTTP:200
check "API documentation" "$(request GET /openapi/v1.json)" HTTP:200 '/api/tickets/{id}/transitions'
check "Swagger page" "$(request GET /swagger/index.html)" HTTP:200

echo "passed=$passed failed=$failed"
[[ $failed -eq 0 ]]
