 Now here are the exact steps to follow:

  ---
  Step 1 — Stop the current nohup process
  pkill -f "opsai-alert-buddy"
  # or find the PID and kill it:
  ps aux | grep "bun\|node" | grep -v grep
  kill <PID>

  Step 2 — Restart with nohup
  cd /Users/keysh/Downloads/ops-buddy-demo/opsai-alert-buddy
  nohup bun run dev > nohup.out 2>&1 &

  Step 3 — Watch the logs
  tail -f nohup.out

  Step 4 — Confirm the poller started
  You should see within a few seconds:
  [alarm-monitor] starting, interval=10000ms
  [alarm-monitor] channel=<resolved-id> total_messages=X startTs=...

  Step 5 — Send a Grafana test alert to ops-de-apac-alarms-dummy and watch nohup.out for the
  next [alarm-monitor] cycle (within 10 seconds).

nohup npm run dev -- --port 5173 > nohup.out 2>&1 &
  
