# Cap épargne, application iOS

Budget, sortie des dettes, épargne et module « Décider » (scénarios, financements, parties prenantes, analyse critique par Claude).
iOS 17.5 ou plus. Les données restent sur l'iPhone.

## Installer sans Mac et sans compte Apple payant
1. Mettez ce dossier dans un dépôt GitHub. Settings, Pages, Source : GitHub Actions.
2. Le site est mis en ligne automatiquement. Ouvrez son adresse dans Safari sur l'iPhone.
3. Partager, « Sur l'écran d'accueil ». L'app s'ouvre en plein écran et marche hors ligne.
Seul le programme est en ligne ; vos chiffres restent sur l'iPhone. Les rappels de bilan n'existent que dans la version TestFlight.

## Installer par TestFlight, sans Mac
Il faut un compte Apple Developer payant.
1. App Store Connect : créez l'app avec l'identifiant `ch.capepargne.app` (ou un autre, à mettre dans la variable GitHub `BUNDLE_ID`).
2. Users and Access, Integrations : créez une clé API d'équipe avec le rôle Admin.
3. GitHub, Settings, Secrets and variables, Actions : ajoutez `ASC_KEY_ID`, `ASC_ISSUER_ID`, `ASC_PRIVATE_KEY` (contenu du fichier .p8) et `APPLE_TEAM_ID`. Ne les envoyez à personne.
4. Actions, « Envoyer sur TestFlight », Run workflow. Installez ensuite l'app depuis TestFlight.

## 1. Vérifier que tout compile, sans Mac
1. Créez un dépôt GitHub privé et envoyez-y le contenu de ce dossier.
2. Onglet Actions : « Vérifier l'app iOS » compile l'app pour le simulateur.

## 2. L'installer sur votre iPhone, avec un Mac
1. Installez la dernière version de Xcode et Node 24.
2. Dans ce dossier : `npm ci`, puis `npm run ios`, puis `npm run open`.
3. Dans Xcode : cible App, Signing & Capabilities, choisissez votre équipe Apple et un identifiant unique (à la place de `ch.capepargne.app`).
4. Branchez l'iPhone et appuyez sur Exécuter.

TestFlight et l'App Store demandent un compte Apple Developer payant.

## 3. Activer l'IA (Supabase + clé Anthropic)
La clé Anthropic ne doit jamais se trouver dans l'app : elle reste sur votre serveur.

    cd server
    supabase link --project-ref VOTRE_PROJET
    supabase secrets set ANTHROPIC_API_KEY=... APP_CODE=...
    supabase functions deploy analyse

`APP_CODE` : au moins 20 caractères aléatoires (`openssl rand -hex 24`).
Dans l'app, Réglages : adresse `https://VOTRE_PROJET.supabase.co/functions/v1/analyse` et ce même code.
Fixez une limite de dépense dans la console Anthropic. Chaque analyse et chaque recherche web est facturée.

## Récupérer vos données actuelles
Dans la page Claude : Réglages, Sauvegarder mes données. Dans l'app : Réglages, Restaurer.

## Avant une publication
- Le code d'accès unique convient pour vous et quelques testeurs. Pour le public, il faut des comptes et une limite par personne.
- Il faut une politique de confidentialité, et le statut de l'app au regard de la LSFin doit être vérifié par un juriste.
- Il n'y a pas de flux boursier à la seconde : les données de marché viennent d'une recherche web lancée à la demande.

## Modifier l'app
Tout l'écran est dans `web/index.html` (la même page que dans Claude). Le pont iPhone est dans `src/`.
Après une modification : `npm run ios`.
