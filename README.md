# Stage Studio

Application statique en français pour préparer et suivre des candidatures de stage. GitHub Pages héberge l’interface ; Supabase fournit la connexion, la base de données et la fonction d’analyse IA.

## 1. Créer et configurer Supabase

1. Créez un projet Supabase et gardez son URL ainsi que sa clé publique `anon`/`publishable` à portée de main. Elles seront utilisées dans le navigateur ; **n’utilisez jamais la clé `service_role`/`secret` dans ce site**.
2. Dans **SQL Editor**, exécutez le contenu de `supabase/migrations/001_init.sql`.
3. Dans **Authentication > Providers**, activez Email.
4. Après avoir choisi l’adresse GitHub Pages (étape 3), ajoutez-la dans **Authentication > URL Configuration** comme `Site URL` et `Redirect URL`. Pour un dépôt nommé `stage-studio`, l’adresse est généralement `https://VOTRE-UTILISATEUR.github.io/stage-studio/`.

## 2. Configurer la fonction d’analyse IA

La clé du fournisseur IA doit rester un secret Supabase, jamais dans `config.js` ni dans GitHub.

1. Installez la [CLI Supabase](https://supabase.com/docs/guides/cli), puis depuis la racine du projet :

   ```sh
   supabase login
   supabase link --project-ref VOTRE_PROJECT_REF
   ```

2. Copiez `supabase/functions/.env.example` vers `supabase/functions/.env`, puis remplacez `VOTRE_CLE_IA` par votre clé de fournisseur IA. Ce fichier est ignoré par Git.
3. Envoyez les secrets et déployez la fonction :

   ```sh
   supabase secrets set --env-file supabase/functions/.env
   supabase functions deploy analyze-offer
   ```

Le nom du modèle par défaut est `gpt-4o-mini`. Si votre fournisseur utilise une URL ou un modèle différent, modifiez `LLM_BASE_URL` et `LLM_MODEL` dans le fichier local.

## 3. Publier sur GitHub Pages

1. Dans GitHub, créez un dépôt vide. Comme le site est public et ne contient aucun secret, un dépôt public est le choix le plus simple. Ne cochez pas l’ajout automatique d’un README ou d’une licence.
2. Dans `config.js`, remplacez `SUPABASE_URL` et `SUPABASE_ANON_KEY` par l’URL du projet et la clé publique `anon`/`publishable` fournies par Supabase.
3. Depuis la racine du projet, reliez le dossier au dépôt que vous venez de créer et publiez-le :

   ```sh
   git init -b main
   git add .
   git commit -m "Initial Stage Studio"
   git remote add origin https://github.com/VOTRE-UTILISATEUR/VOTRE-DEPOT.git
   git push -u origin main
   ```

4. Dans le dépôt GitHub, ouvrez **Settings > Pages** et sélectionnez **Deploy from a branch**, branche `main`, dossier `/ (root)`, puis **Save**.
5. Attendez la publication, puis ouvrez l’adresse affichée dans Pages. Vérifiez la connexion par lien magique, l’enregistrement du profil, l’analyse et le suivi.

La clé `anon`/`publishable` est visible côté navigateur par conception : la protection des données repose sur les politiques RLS de la base. Les clés `service_role`, `secret` et IA ne doivent jamais être publiées.

## Limites

Certains sites (LinkedIn, Indeed, Welcome to the Jungle) empêchent la lecture automatique : collez le texte de l’offre dans le champ prévu. Relisez toujours les documents générés avant envoi.
