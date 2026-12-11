# Self-hosting FanFront

FanFront is one small Node.js server. It doesn't use a database, and nothing needs to be saved between restarts. Pick the way to run it that suits you:

| You want to… | Go to |
| --- | --- |
| Try it on your own computer | [Run it locally](#run-it-locally) |
| Run it on a home server, NAS or Raspberry Pi | [Docker / Podman](#docker--podman) or [Node + systemd](#node--systemd-linux) |
| Use your own domain with HTTPS | [Reverse proxy](#your-own-domain-with-https) |
| Let only yourself use it | [Keep it private](#keep-it-private) |
| Skip managing a server | [Hosting platforms](#hosting-platforms) |

> **GitHub Pages and other static hosts won't work.** FanFront has to run server code to talk to Fandom, keep your login and clean up pages. See the [FAQ](../README.md#faq).

## Settings

All settings are environment variables, and all are optional. Copy [`.env.example`](../.env.example) to `.env` to set them.

| Variable | Default | What it does |
| --- | --- | --- |
| `PORT` | `3000` | Port to listen on |
| `HOST` | `0.0.0.0` | Interface to listen on. Use `127.0.0.1` when a reverse proxy on the same machine is the only thing that should reach it. |
| `ORIGIN` | (none) | The public URL people use, such as `https://wiki.example.com`. **Set this whenever FanFront is behind a domain or a reverse proxy**, otherwise logging in and editing fail. |
| `PROTOCOL_HEADER`, `HOST_HEADER` | (none) | An alternative to `ORIGIN`: trust the proxy's `x-forwarded-proto` and `x-forwarded-host` headers. |
| `BODY_SIZE_LIMIT` | `512K` (`12M` in Docker) | Largest request FanFront accepts. Raise it to upload big files to a wiki. |
| `INDIE_WIKIS` | `banner` | What to do on a Fandom wiki that has an independent or official home elsewhere: `banner` shows a note linking to it, `redirect` sends readers straight there, `off` does neither. Each visitor can change it at the bottom of the home page. |
| `UPDATE_CHECK` | `on` | Every 6 hours the server asks GitHub whether FanFront has changed since your build, sending only the build's commit id. Pages show a banner when an update is out. Set to `off` to never check. |
| `UPDATE_REPO` | `softuxyz/fanfront` | Where to look for updates, as `owner/name` or `owner/name@branch`. Point it at your fork if you run one. |

A few things to know before running it:

- **Run one instance.** Logins live in the server's memory. If you run several copies behind a load balancer, people get logged out at random.
- **Restarting logs everyone out.** That's deliberate, so bot passwords never touch the disk.
- **Your server's IP does the fetching.** Every page anyone reads is fetched from Fandom by your server, so keep a public instance's traffic reasonable.

## Run it locally

You need [Node.js](https://nodejs.org) 20.19 or newer (`node -v` shows your version).

```bash
git clone https://github.com/softuxyz/fanfront.git
cd fanfront
npm install
npm run build
npm start
```

Open <http://localhost:3000>. This works the same on Windows, macOS and Linux. To pick up settings from a `.env` file, start it with `node --env-file=.env build` instead of `npm start`.

## Docker / Podman

The repository has a `Dockerfile` and a `compose.yaml`.

```bash
git clone https://github.com/softuxyz/fanfront.git
cd fanfront
cp .env.example .env      # optional: edit settings
docker compose up -d --build
```

FanFront is now on port 3000 of that machine, for example `http://192.168.1.50:3000` on your home network. It restarts by itself after a reboot.

Podman works the same way with `podman compose up -d --build`, or without compose:

```bash
podman build -t fanfront .
podman run -d --name fanfront -p 3000:3000 --restart unless-stopped fanfront
```

To see the logs, run `docker compose logs -f`.

## Node + systemd (Linux)

This option is good for a VPS or a Raspberry Pi without Docker.

1. Install Node.js 20.19 or newer from your distribution or from [nodejs.org](https://nodejs.org/en/download).
2. Create a user and build the app:

   ```bash
   sudo useradd --system --create-home --home-dir /opt/fanfront fanfront
   sudo -u fanfront git clone https://github.com/softuxyz/fanfront.git /opt/fanfront/app
   cd /opt/fanfront/app
   sudo -u fanfront npm ci
   sudo -u fanfront npm run build
   sudo -u fanfront cp .env.example .env    # then edit it
   ```

3. Create `/etc/systemd/system/fanfront.service`:

   ```ini
   [Unit]
   Description=FanFront
   After=network-online.target
   Wants=network-online.target

   [Service]
   User=fanfront
   WorkingDirectory=/opt/fanfront/app
   EnvironmentFile=/opt/fanfront/app/.env
   ExecStart=/usr/bin/node build
   Restart=on-failure
   NoNewPrivileges=true
   ProtectSystem=strict
   ProtectHome=true
   PrivateTmp=true

   [Install]
   WantedBy=multi-user.target
   ```

   Check where Node lives with `which node`, and adjust `ExecStart` if it isn't `/usr/bin/node`.

4. Start it:

   ```bash
   sudo systemctl daemon-reload
   sudo systemctl enable --now fanfront
   journalctl -u fanfront -f      # logs
   ```

## Your own domain with HTTPS

Point a DNS record for your domain, say `wiki.example.com`, at the server. Then put a reverse proxy in front of FanFront. In FanFront's `.env`, set:

```bash
ORIGIN=https://wiki.example.com
HOST=127.0.0.1     # only the proxy can reach it (not for Docker, see below)
```

With Docker, keep `HOST=0.0.0.0` and change the port line in `compose.yaml` to `"127.0.0.1:3000:3000"` instead.

### Caddy (easiest: it gets HTTPS certificates by itself)

`/etc/caddy/Caddyfile`:

```caddy
wiki.example.com {
	reverse_proxy 127.0.0.1:3000
}
```

Run `sudo systemctl reload caddy` and you're done.

### nginx

```nginx
server {
    listen 80;
    server_name wiki.example.com;

    client_max_body_size 12m;   # match BODY_SIZE_LIMIT for uploads

    location / {
        proxy_pass http://127.0.0.1:3000;
        proxy_set_header Host $host;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
    }
}
```

Then get a certificate with `sudo certbot --nginx -d wiki.example.com`.

## Keep it private

Anyone who can reach your instance can browse through it. Logins are per visitor, so nobody can use *your* Fandom account, but they do use your server's bandwidth and IP address. For a personal instance, pick one of these:

- **Stay on your home network.** Don't forward the port on your router.
- **Use a VPN such as [Tailscale](https://tailscale.com).** Install it on the server and your devices, then open `http://<server-name>:3000` from anywhere.
- **Add a password at the proxy.** With Caddy, run `caddy hash-password`, then:

  ```caddy
  wiki.example.com {
  	basic_auth {
  		yourname <paste the hash here>
  	}
  	reverse_proxy 127.0.0.1:3000
  }
  ```

  With nginx, use `auth_basic` and an `htpasswd` file.

## Hosting platforms

Any service that runs a Docker image or a Node app works. Whichever you use:

- Run **exactly one instance**, and turn off autoscaling.
- Set `ORIGIN` to the URL the platform gives you, such as `https://fanfront.fly.dev`.
- Free tiers that sleep when idle log you out each time they sleep.

**Fly.io.** Run `fly launch` in the repository. It finds the `Dockerfile`; set the internal port to 3000. Then:

```bash
fly secrets set ORIGIN=https://<your-app>.fly.dev
fly scale count 1
fly deploy
```

**Render.** Create a new *Web Service* from your fork and choose the *Docker* runtime. Under *Environment*, add `ORIGIN=https://<your-app>.onrender.com`.

**Railway.** Create a new project from your GitHub fork. It builds from the `Dockerfile` and sets `PORT` for you. Add `ORIGIN` with the domain Railway assigns.

## Updating

```bash
git pull
docker compose up -d --build                         # Docker
# or
npm ci && npm run build && sudo systemctl restart fanfront   # systemd
```

Updating restarts the server, so you'll need to log in again.

FanFront tells you when to do this: when the repository has changes since your build (other than documentation), every page shows a banner saying how many updates you're behind, with links to this section and to the list of changes. Anyone can hide it until the next update. The home page footer shows the version you're running.

The check relies on the build knowing its commit. Builds from a git checkout, including `docker compose up --build`, find it on their own. If you build the image somewhere without the `.git` folder, pass it in: `docker build --build-arg FANFRONT_COMMIT=$(git rev-parse HEAD) .`

## Troubleshooting

| Problem | Fix |
| --- | --- |
| "Cross-site POST form submissions are forbidden" when logging in or saving | Set `ORIGIN` to the exact URL in your address bar, including `https://` and any port, then restart. |
| Logged in, but the next page says you're logged out | Behind HTTPS, make sure `ORIGIN` starts with `https://`. If you're running several instances, run one. |
| Uploads fail with "Content too large" | Raise `BODY_SIZE_LIMIT`, and `client_max_body_size` in nginx. |
| Every wiki says "not found" or times out | Check that the server can reach Fandom: `curl -I https://community.fandom.com/api.php`. |
| Some images don't load | Fandom's image server sometimes challenges unusual traffic. It's on Fandom's side; reloading usually fixes it. |
| Port 3000 is taken | Set `PORT` to another number, and change the port mapping in `compose.yaml`. |
