# Foundations of Quiet Prayer

A minimal, calm, progressive Christian prayer web app prototype and companion editorial website built with Vite, React, TypeScript, and Tailwind CSS.

See [PLAN.md](./PLAN.md) for full product constraints, theological/trauma-safe guardrails, and the upcoming thematic journeys roadmap (Joy, Grief & Lament, Low Seasons & Depression, Patient Forgiveness).

## Local Development

```bash
npm install
npm run dev
```

## Production Build

```bash
npm run build
npm run preview
```

## Deploying to GitHub Pages

This project is pre-configured with `base: './'` in `vite.config.ts` and an automated GitHub Actions workflow in `.github/workflows/deploy.yml`.

1. Create a new repository on GitHub (e.g., `quiet-prayer`).
2. Push this project to the `main` branch:
   ```bash
   git init
   git branch -M main
   git add .
   git commit -m "Initial Foundations of Quiet Prayer website and app"
   git remote add origin https://github.com/<your-username>/<your-repo>.git
   git push -u origin main
   ```
3. In your GitHub repository, go to **Settings → Pages**, and under **Build and deployment → Source**, choose **GitHub Actions**.
4. Your site will deploy automatically to `https://<your-username>.github.io/<your-repo>/` on every push to `main`.
