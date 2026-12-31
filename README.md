# CampusAssist

A campus support prototype with source-linked answers, notice revisions and practice scenarios using simulated data. The interface also uses the name CampusDesk.

## Local preview

Use Node.js 22 or later and npm. From the repository root:

```sh
npm ci --prefix react-app
npm run build --prefix react-app
node scripts/build-campusdesk-hosted.mjs
node scripts/preview-campus-assistant.mjs
```

Open http://127.0.0.1:4173/ and try a practice scenario. Practice requests simulate office delivery. Run the offline checks with `node --test tests/*.test.js`.
