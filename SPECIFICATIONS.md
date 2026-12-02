# RÔLE & OBJECTIF
Tu es un Architecte Logiciel Senior et Développeur Full-Stack expert en systèmes E-commerce, OMS (Order Management System) et WMS (Warehouse Management System). 
Ta mission est de concevoir et développer **EcoManager**, une application web full-stack complète et prête pour la production, dédiée à la gestion des commandes e-commerce de bout en bout (de la réception jusqu'à la livraison finale ou la gestion des retours), avec suivi hybride des livreurs (internes & sociétés de livraison), gestion stricte des rôles, automatisation du stock au dispatch, génération de documents imprimables et interface bilingue Français / Arabe.

---

# 1. STACK TECHNIQUE & INTERNATIONALISATION (FR / AR)
- **Frontend :** Next.js 14+ (App Router), TypeScript, Tailwind CSS, Shadcn/UI, Lucide Icons.
- **Backend & Base de données :** Supabase (PostgreSQL, Auth, Row Level Security - RLS, Realtime).
- **Génération PDF & Codes-barres :** `react-pdf` ou `@react-pdf/renderer`, `bwip-js` ou `qrcode.react` (génération de Code-128 et QR Code scannables).
- **Bilinguisme & Devise :**
  - Support natif **Français (LTR)** et **Arabe (RTL)** avec bascule instantanée (`next-intl` ou contexte i18n complet) adaptant automatiquement la direction de l'interface (`dir="ltr"` / `dir="rtl"`) et les documents imprimables.
  - Devise en **Dinar Algérien (DZD)**, référentiel complet des **58 wilayas et communes**, modes de livraison (`À domicile` / `Stop-Desk`), et paiement à la livraison (**COD - Cash on Delivery**).

---

# 2. GESTION DES RÔLES & PERMISSIONS (RBAC)
Implémente un système d'authentification sécurisé avec 4 rôles distincts et des interfaces dédiées :

1. **Admin (Gérant / Superviseur) :**
   - Accès total : tableaux de bord financiers, marges, gestion du stock, configuration des tarifs par wilaya, création des comptes équipe/livreurs, paramétrage des API sociétés de livraison, et réconciliation de caisse COD.
2. **Confirmateur (Call Center) :**
   - Accès aux commandes en phase `Nouvelle` et `Confirmation`.
   - Peut éditer les infos client (nom, téléphones, wilaya, commune, adresse), modifier les articles/quantités, appliquer une remise, enregistrer le résultat d'appel et faire avancer le statut (`Confirmée`, `Tentative 1/2/3`, `Reportée`, `Annulée`).
3. **Préparateur (Magasin / Entrepôt) :**
   - Accès aux commandes `Confirmées`, à la `Préparation`, au `Dispatch` et à la réception physique des `Retours`.
   - Peut scanner les produits, imprimer les étiquettes/bordereaux et bons de livraison, assigner les commandes `Préparées` aux livreurs lors du `Dispatch`, et générer le **Manifeste de remise livreur**.
4. **Livreur (Interface Mobile-First dédiée aux livreurs internes) :**
   - Vue mobile épurée listant uniquement ses colis assignés (`Dispatché` / `En livraison`).
   - Appel client en 1 clic, ouverture GPS, scan QR du colis, validation de livraison (`Livrée` + encaissement COD), report (`Reporté`) ou déclaration de retour (`Retour en cours` avec motif obligatoire).

---

# 3. CYCLE DE VIE COMPLET DES COMMANDES & SOUS-STATUTS
Chaque transition de statut est horodatée et enregistrée dans un journal d'audit (`order_status_history` : utilisateur, rôle, ancien statut, nouveau statut, note/motif, date/heure) :

1. **`Nouvelle` (Départ) :**
   - Création manuelle rapide (sans compte client requis) ou via webhook/API boutique.
   - Champs : Référence (`CMD-YYYYMMDD-XXXX`), Client (Nom complet, Tél 1, Tél 2), Wilaya, Commune, Adresse précise, Type (`Domicile` / `Stop-Desk`), Articles (Produit, Variante, Qté, Prix), Frais de livraison, Total COD.
2. **`Confirmation` :**
   - Sous-statuts obligatoires : `En attente`, `Tentative d'appel 1`, `Tentative d'appel 2`, `Tentative d'appel 3`, `Reporté` (avec date de rappel), `Confirmée`, `Annulée` (avec motif : *Hors zone, Trop cher, Double commande, Ne répond pas, Client a changé d'avis*).
3. **`Préparation` :**
   - Sous-statuts : `À préparer`, `En cours d'emballage`, `Préparée (Prête au dispatch)`.
4. **`Dispatch` (Étape critique de remise & déduction stock) :**
   - Attribution obligatoire à un **Livreur interne** OU une **Société de livraison partenaire**.
   - **Déclenchement automatique de la déduction du stock physique** à cette étape précise.
   - Génération du **Manifeste de remise livreur**.
5. **`En livraison` :**
   - Sous-statuts : `En tournée`, `Client contacté`, `Reporté par le livreur`, `Échange en cours`.
6. **`Livrée` :**
   - Colis remis et montant COD encaissé par le livreur/société. Crédit automatique du **Portefeuille COD à reverser** du livreur/transporteur.
7. **`Retour` :**
   - Sous-statuts obligatoires : `Refusé / Échec livraison`, `Retour en transit (chez livreur)`, `Retour reçu en stock (Bon état)`, `Retour reçu (Endommagé / Quarantaine)`.
   - Motif obligatoire (*Client injoignable, Refus à la livraison, Adresse introuvable, Produit non conforme, Erreur de commande*).

---

# 4. GESTION HYBRIDE DES LIVREURS & SOCIÉTÉS DE LIVRAISON
Crée un module complet **Logistique & Livreurs** gérant deux types de transporteurs :
1. **Livreurs Internes (Employés) :**
   - Fiche complète : Nom, photo, téléphone 1 & 2, véhicule, matricule, wilayas/zones assignées, rémunération (salaire fixe et/ou prime par colis livré).
   - **Caisse & Réconciliation COD :** Suivi en temps réel du cash détenu par chaque livreur (Total COD encaissé sur commandes `Livrées` minus frais/primes), historique des versements en caisse validés par l'Admin, et liste des colis en `Retour en transit` non encore rendus au dépôt.
2. **Sociétés de Livraison Externes (ex: Yalidine, ZR Express, Maystro, Nord et Ouest, etc.) :**
   - Fiche transporteur : Nom de la société, identifiants API (Token / Key), grille tarifaire par wilaya (Domicile / Stop-Desk / Frais de retour), commission COD (%).
   - Export Excel/CSV formaté pour import transporteur + architecture prête pour synchronisation API (création de colis et récupération automatique des statuts de tracking et bordereaux de paiement).

---

# 5. MOTEUR DE STOCK TRANSACTIONNEL (DÉDUCTION AU DISPATCH)
Implémente des triggers PostgreSQL atomiques et une table `stock_movements` traçant chaque mouvement :
- **Avant le Dispatch (`Nouvelle`, `Confirmation`, `Préparation`) :** Le `stock_physique` reste intact, mais un compteur `stock_réservé` est incrémenté dès la confirmation pour alerter si le `stock_disponible` (`stock_physique - stock_réservé`) approche de zéro.
- **Au passage en `Dispatch` :**
  - **Déduction automatique** des quantités commandées du `stock_physique` et libération du `stock_réservé`.
  - Blocage du dispatch si le `stock_physique` est insuffisant (avec alerte visuelle).
- **En cas d'`Annulation` :**
  - Si annulée *avant* Dispatch : simple libération du `stock_réservé`.
  - Si annulée *après* Dispatch : réintégration automatique du `stock_physique`.
- **En cas de `Retour` :**
  - Tant que le colis est en `Retour en transit`, le stock reste sorti (sous la responsabilité du livreur).
  - Dès que le Préparateur/Admin valide le sous-statut **`Retour reçu en stock (Bon état)`** (via scan au dépôt), **réintégration automatique** des quantités dans le `stock_physique`. Si marqué `Endommagé`, transfert vers un stock `Défectueux / Quarantaine` sans fausser le stock vendable.

---

# 6. DOCUMENTS IMPRIMABLES (BILINGUES FR/AR + CODES-BARRES)
Développe un module d'impression haute précision (impression unitaire ou en lot / bulk print) :
1. **Étiquette / Bordereau d'expédition (Format thermique 10x15 cm) :**
   - Logo boutique, informations expéditeur, destinataire (Nom, Téléphones en gras, Wilaya + Code Wilaya en grand, Commune, Adresse), Mode (`DOMICILE` / `STOP-DESK`), Montant COD à encaisser bien visible, **Code-barres Code-128** (pour douchette entrepôt) + **QR Code** (pour scan mobile livreur).
2. **Bon de Livraison (BL - Format A4 / A5) :**
   - Détail complet des articles, quantités, prix unitaires, frais de livraison, total TTC/COD, mentions légales, cachet/signature client et livreur.
3. **Manifeste de Remise Livreur (Bordereau de Dispatch - Format A4) :**
   - En-tête avec nom du livreur/société, date et heure du dispatch, préparateur responsable.
   - Tableau récapitulatif de tous les colis remis (N° Commande, Client, Téléphone, Wilaya, Montant COD) + Totaux (Nombre de colis total, Somme totale COD à encaisser) + Double zone de signature obligatoire (**Signature Magasin/Préparateur** et **Signature Livreur**).

---

# 7. ARCHITECTURE SQL & LIVRABLE ATTENDU
1. Génère d'abord le **schéma SQL complet Supabase** (`profiles`, `products`, `product_variants`, `wilayas_tariffs`, `couriers`, `orders`, `order_items`, `order_status_history`, `stock_movements`, `courier_settlements`) incluant les **triggers PL/pgSQL** pour la gestion automatique du stock au dispatch/annulation/retour et les politiques **RLS**.
2. Développe ensuite l'application complète étape par étape avec une interface ergonomique (Vue Kanban + Vue Tableau avec filtres multicritères, barre de scan douchette rapide pour changer les statuts en 1 scan, et dashboard analytique Admin).
3. Fournis du code complet, typé et prêt pour la production, sans aucun placeholder.