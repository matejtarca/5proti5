## Overview

This is a clone of a popular gameshow in Slovakia called 5 proti 5 (Family Feud style game). It provides an option to define multiple rounds with answers.

## Starting the application

### Prerequisites

You need **Node.js** (version 20.19+, 22.12+ or 24+; the latest LTS is recommended) and the **pnpm** package manager.

#### Installing Node.js

Check whether you already have a suitable version:
```
node --version
```

If not, pick one of these options:

- **Official installer** – download the LTS version from [nodejs.org](https://nodejs.org/en/download) and run it.
- **Homebrew (macOS)**:
  ```
  brew install node
  ```
- **nvm (macOS / Linux, recommended if you work on several projects)** – install [nvm](https://github.com/nvm-sh/nvm#installing-and-updating), then:
  ```
  nvm install --lts
  nvm use --lts
  ```
- **Windows** – use the official installer, or [nvm-windows](https://github.com/coreybutler/nvm-windows) / `winget install OpenJS.NodeJS.LTS`.

#### Installing pnpm

The simplest way is via npm, which comes bundled with Node.js:
```
npm install -g pnpm
```

Alternatively, use the standalone installer:
- macOS / Linux: `curl -fsSL https://get.pnpm.io/install.sh | sh -`
- Windows (PowerShell): `Invoke-WebRequest https://get.pnpm.io/install.ps1 -UseBasicParsing | Invoke-Expression`
- Homebrew: `brew install pnpm`

Verify the installation (you may need to open a new terminal first):
```
pnpm --version
```

See the [pnpm installation docs](https://pnpm.io/installation) for more options.

### Setup

1. Fill out the `.env` file with `DATABASE_URL` variable pointing to a file that will be used for the sqlite3 database (it doesn't have to exist). E.g.:
```
DATABASE_URL="file:./prisma/dev.db"
```
2. Install all dependcies by running
```
pnpm install
```
3. Run database migrations:
```
pnpm prisma migrate dev
```
4. Start the dev server (will be started on `localhost:3000`)
```
pnpm dev
```

## Using the application

- Open `localhost:3000/admin` to set up the show: create a game, name its two teams, add rounds (question, points multiplier, up to 9 answers with points), reorder or edit everything, and adjust team scores.
- Start the game from the admin (the **Start** button, or **Play** on a round to jump to it), or navigate to `localhost:3000` and click on start game
- The game is controlled by keyboard as follows:
  - `1-9` reveals the corresponding answer
  - `x` marks wrong answer (if in initial state the X will be displayed globally, otherwise it will be assigned to current team).
  - `left right arrow keys` chooses which team is playing the question (has to be pressed after second answer is shown, but can be pressed earlier)
  - `n` goes to the next round.
- The game is trying to follow the rules of "5 proti 5" as closely as possible and won't allow you to do unexpected things.

## Preview
![preview](./public/preview.png)
