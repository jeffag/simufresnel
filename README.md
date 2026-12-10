# SimuFresnel

Vecteurs de Fresnel animés et sinusoïdes associées, pour le Bac Pro CIEL : amplitude, phase à
l'origine, déphasage entre deux tensions, somme de deux tensions.

D'après les applets GeoGebra « Vecteur de Fresnel » de Tititia (<https://www.geogebra.org/m/aUfUDyn8>)
et « Vecteurs de Fresnel » de Michaël Ladrière (<https://www.geogebra.org/m/Est9DzA7>), dans la même
présentation que SimuOscillo et SimuOTDR.

Site statique en HTML/CSS/JavaScript (modules ES), sans construction ni dépendance.
Les fichiers doivent être servis par un serveur web (les modules ne se chargent pas en `file://`) :

```bash
cd html
python -m http.server 8791
```

puis http://localhost:8791/

## Ce que contient l'application

Convention : *u*(*t*) = *Û* sin(*ωt* + *φ*). Le vecteur tourne dans le sens inverse des aiguilles
d'une montre ; la valeur instantanée est sa projection sur l'axe vertical.

- **Diagramme de Fresnel** (à gauche) : cercles gradués en volts, rayons tous les 15°, axe
  horizontal = origine des phases, angle *ωt* + *φ* et position à *t* = 0 en pointillés.
- **Sinusoïdes** (à droite) : tracées au fil du temps sur deux périodes, même échelle verticale que
  le diagramme ; la projection relie l'extrémité du vecteur au point de la courbe. Axe du temps
  gradué en T/4, T/2… et en ms.
- **Réglages** : *Û* (0 → 10 V) et *φ* (−180° → 180°, pas de 5°) pour chaque vecteur, aussi en
  faisant glisser l'extrémité du vecteur ; second vecteur *U*₂ ; somme *U*₁ + *U*₂ (parallélogramme).
- **Temps** : fréquence (50 Hz → 10 kHz), lecture / pause, retour à *t* = 0, curseur du temps,
  vitesse. Clavier : barre d'espace (lecture / pause), ← → (pas de 5°).
- **Expressions** : *u*(*t*) avec *ω* et *φ* en radians, *T*, valeurs instantanées ; déphasage
  dans la barre du haut (« u₂ en avance / en retard »).
- **Entraînement** : vecteur(s) tirés au hasard, réglages masqués. L'élève lit sur le diagramme
  (courbe masquée) ou sur la sinusoïde (diagramme masqué) *Û*₁ et *φ*₁, et avec un second vecteur
  *Û*₂, le déphasage *φ*₂ − *φ*₁ et le sens (avance, retard, en phase, opposition).
  Tolérances : 5 % (au moins 0,15 V) sur les amplitudes, 5° sur les angles. Correction détaillée,
  score conservé dans le navigateur.
- Thème clair / sombre, plein écran.

## Organisation

Le dépôt reprend la structure de `/var/www/simufresnel/` sur SRV-WEB-CIEL (7.22.0.20, Apache) :

```
html/    ->  /var/www/simufresnel/html/   DocumentRoot du vhost simufresnel.eetaae.fr (contenu copié tel quel)
logs/    ->  /var/www/simufresnel/logs/   error.log et access.log d'Apache (vide dans le dépôt)
```

- `html/index.html`, `html/css/style.css`, `html/icons/` — page, apparence, icône.
- `html/js/ecran.js` — dessin de l'écran (diagramme et sinusoïdes, canvas).
- `html/js/app.js` — commandes, animation, vecteurs déplaçables, expressions, entraînement.
- `html/js/format.js` — nombres à la française (commun avec SimuOscillo).
- `deploiement/deployer.sh` — mise à jour sur le serveur nginx du labo (comme SimuOscillo).
- `deploiement/deployer-ciel.sh` — copie de `html/` sur SRV-WEB-CIEL (à lancer seulement sur demande).
