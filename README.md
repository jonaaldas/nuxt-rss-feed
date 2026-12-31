# Nuxt Minimal Starter

Look at the [Nuxt documentation](https://nuxt.com/docs/getting-started/introduction) to learn more.

## Setup

Make sure to install dependencies:

```bash
# npm
npm install

# pnpm
pnpm install

# yarn
yarn install

# bun
bun install
```

## Development Server

Start the development server on `http://localhost:3000`:

```bash
# npm
npm run dev

# pnpm
pnpm dev

# yarn
yarn dev

# bun
bun run dev
```

## Production

Build the application for production:

```bash
# npm
npm run build

# pnpm
pnpm build

# yarn
yarn build

# bun
bun run build
```

Locally preview production build:

```bash
# npm
npm run preview

# pnpm
pnpm preview

# yarn
yarn preview

# bun
bun run preview
```

Check out the [deployment documentation](https://nuxt.com/docs/getting-started/deployment) for more information.

## iPhone and iPad (Expo)

The React Native starter in `mobile/` uses the bundle ID `com.aldas.rssfeed`.
It currently displays the app name. Feed reading and authentication remain
in the Nuxt web app.

From the repository root, install the mobile dependencies and start Expo.

```bash
bun install --cwd mobile
bun run mobile
```

Scan the QR code with an iPhone or iPad running Expo Go. For the iOS
Simulator, use `bun run ios:dev` with Xcode installed.
