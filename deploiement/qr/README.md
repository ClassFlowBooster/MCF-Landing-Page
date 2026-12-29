# Site mcf-qr : la redirection du QR code du kakémono

`qr.myclassflow.fr` est le projet Cloudflare Pages `mcf-qr` (domaine personnalisé, CNAME vers
`mcf-qr.pages.dev`). Il ne contient que cette redirection : `_redirects` renvoie toute adresse vers
la page cible (302), et `index.html` fait de même si `_redirects` n'est pas lu.

Ce dossier est sous `deploiement/` : il n'est jamais publié sur myclassflow.fr (retiré de l'image
par le `Dockerfile`, 404 dans `deploiement/nginx.conf`).

## Cible actuelle

`https://myclassflow.fr/` (accueil). Avant le 29/12/2026 : `/salon/`, page retirée le 17/11
(offre salon close, MCF-App#549), ce qui faisait aboutir le QR sur une 404.

Pour changer de cible, modifier l'adresse dans les deux fichiers, puis redéployer.

## Déployer (à la main, avec un jeton Cloudflare « Pages : Edit »)

```bash
CLOUDFLARE_API_TOKEN=… CLOUDFLARE_ACCOUNT_ID=… npx wrangler@4.177.0 pages deploy deploiement/qr --project-name=mcf-qr --branch=main
```

Contrôle : `curl -sI https://qr.myclassflow.fr | grep -i location` doit afficher la cible.
