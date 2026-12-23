# Aturan & Panduan Deploy VPS — Family 100 (`php-mvc`)

Standar deploy agar seragam dengan seluruh aplikasi di `/opt/maheerapps/`:

- **Folder di VPS:** `/opt/maheerapps/family100`
- **Container:** `family100_app` (PHP 8.3 + Apache + SQLite, port internal `80`)
- **Docker Network:** `proxy` (eksternal, sama dengan `npm`)
- **Domain:** `family100.maheerapps.my.id`

## Langkah Deploy Pertama Kali di VPS
```bash
sudo mkdir -p /opt/maheerapps/family100 && sudo chown -R $USER:$USER /opt/maheerapps/family100
git clone <URL_REPO_GITHUB> /opt/maheerapps/family100
cd /opt/maheerapps/family100
sudo docker compose up -d --build
```

## Update Rutin Setelah `git push`
```bash
cd /opt/maheerapps/family100 && git pull origin main && sudo docker compose up -d --build
```

## Nginx Proxy Manager (`http://127.0.0.1:18181`)
- **Forward Hostname / IP:** `family100_app`
- **Forward Port:** `80`
- **SSL:** Cloudflare (`Full`)
