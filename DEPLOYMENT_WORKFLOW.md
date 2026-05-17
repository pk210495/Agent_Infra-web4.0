# Deployment Workflow

This repository is now split into three Docker Compose layers:

- `docker-compose.infra.yml`
- `docker-compose.agents.yml`
- `docker-compose.sandbox.yml`

Use this workflow to push the files from your local machine to git, then pull them onto VPS1.

## 1. Push the changes from your local machine

From the repository root on your local system:

```bash
git status
git add docker-compose.infra.yml docker-compose.agents.yml docker-compose.sandbox.yml docker/sandbox/Dockerfile .env.example DEPLOYMENT_WORKFLOW.md README.md
git add src tests fixtures schemas scripts ADAPTER_CONNECTIONS.md ARCHITECTURE.md AGENTS.md ECONOMY.md HANDOFF_PROTOCOL.md QUALITY_GATES.md
git commit -m "Split deployment into infra, agents, and sandbox compose files"
git push origin main
```

If this is the first push to the remote, add the remote first:

```bash
git remote add origin <your-repo-url>
git push -u origin main
```

## 2. Clone or update the repo on VPS1

If the repo is not yet on VPS1:

```bash
sudo mkdir -p /opt/agent-infra
cd /opt/agent-infra
git clone <your-repo-url> repo
cd repo
```

If the repo already exists on VPS1:

```bash
cd /opt/agent-infra/repo
git pull origin main
```

## 3. Prepare host directories on VPS1

```bash
sudo mkdir -p /opt/agent-infra/data
sudo mkdir -p /opt/agent-infra/logs
sudo mkdir -p /opt/agent-infra/workspaces/hermes
sudo mkdir -p /opt/agent-infra/workspaces/claude-code
sudo mkdir -p /opt/agent-infra/workspaces/codex
sudo mkdir -p /opt/agent-infra/workspaces/pi
sudo mkdir -p /opt/agent-infra/workspaces/opencode
sudo chown -R "$USER":"$USER" /opt/agent-infra
```

## 4. Create the worktrees for the sandbox layer

From the repo checkout on VPS1:

```bash
cd /opt/agent-infra/repo
git worktree add /opt/agent-infra/workspaces/hermes -b agent/hermes
git worktree add /opt/agent-infra/workspaces/claude-code -b agent/claude-code
git worktree add /opt/agent-infra/workspaces/codex -b agent/codex
git worktree add /opt/agent-infra/workspaces/pi -b agent/pi
git worktree add /opt/agent-infra/workspaces/opencode -b agent/opencode
```

If you want detached worktrees first and branch them later, use `git worktree add --detach` instead.

## 5. Create `.env` on VPS1

Copy the sample file and fill in your real images:

```bash
cd /opt/agent-infra/repo
cp .env.example .env
```

Edit `.env` and set at least:

- `AGENT_INFRA_ROOT`
- `INFRA_IMAGE`
- `HERMES_IMAGE`
- `CLAUDE_CODE_IMAGE`
- `CODEX_IMAGE`
- `PI_IMAGE`
- `OPENCODE_IMAGE`
- `SANDBOX_IMAGE`

## 6. Start the infra layer

```bash
cd /opt/agent-infra/repo
docker compose -f docker-compose.infra.yml up -d
```

## 7. Start the agent runtime layer

```bash
cd /opt/agent-infra/repo
docker compose -f docker-compose.agents.yml up -d
```

## 8. Start the sandbox workspace layer

```bash
cd /opt/agent-infra/repo
docker compose -f docker-compose.sandbox.yml up -d --build
```

## 9. Verify the stack

```bash
cd /opt/agent-infra/repo
docker compose -f docker-compose.infra.yml ps
docker compose -f docker-compose.agents.yml ps
docker compose -f docker-compose.sandbox.yml ps
```

## 10. Wire the live adapters

The control plane uses command-backed adapters. In practice, point each adapter at the matching runtime container with a `docker exec -i` or `docker compose exec -T` wrapper.

The recommended pattern is:

```bash
export CLAUDE_CODE_COMMAND=/usr/local/bin/run-claude-code
export CODEX_COMMAND=/usr/local/bin/run-codex
export PI_COMMAND=/usr/local/bin/run-pi
export OPENCODE_COMMAND=/usr/local/bin/run-opencode
```

If you prefer direct compose wrappers, point those commands at `docker compose exec -T` invocations that target the containers in `docker-compose.agents.yml`.

Hermes is file-backed. It reads and writes state under `/opt/agent-infra/data`.

## 11. Smoke test

From the repo root on VPS1:

```bash
npm install
npm run typecheck
npm run build
npm test
```

That validates the schema files, the adapters, the persistence layer, and the lifecycle fixtures.
