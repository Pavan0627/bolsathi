# Put it on your own GitHub

## 1. Use your personal identity

Git may be set to a work email. Check first:

```powershell
git config user.email
```

Set your personal details for this project only:

```powershell
git config user.name "Your Name"
git config user.email "your-personal-email@example.com"
```

To keep your address private, use the `noreply` address shown in GitHub under *Settings > Emails*.

## 2. Start a repository

If you started from the zip, there is no history yet:

```powershell
git init -b main
git add .
git status        # .env must NOT be in this list
git commit -m "Add BolSathi"
```

## 3. Create it on GitHub

Sign in to your personal account at [github.com/new](https://github.com/new). Name it `bolsathi`,
choose **Private** or Public, and do not add a README, licence or `.gitignore`.

## 4. Push

```powershell
git remote add origin https://github.com/YOUR-USERNAME/bolsathi.git
git push -u origin main
```

A browser window asks you to sign in. If this computer remembers another GitHub account, put your
username in the address: `https://YOUR-USERNAME@github.com/YOUR-USERNAME/bolsathi.git`.

## Share it

- Private repository: *Settings > Collaborators > Add people*.
- They follow the [setup guide](../SETUP.md) with their own `.env` and AI key.

## If a key is ever pushed

Delete the key at the provider immediately and create a new one. Removing it from the file is not
enough, because it stays in the Git history.
