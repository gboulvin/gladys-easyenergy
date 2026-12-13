# easyEnergy

Prix dynamiques de l'électricité et du gaz aux Pays-Bas (easyEnergy), heure par heure.

L'intégration lit les tarifs publics d'easyEnergy (cloud, sans compte ni clé d'API). Elle s'adresse aux contrats dynamiques néerlandais.

## Installation

1. Dans Gladys, ouvrez **Intégrations**, puis le store des intégrations externes.
2. Cherchez **easyEnergy** et cliquez sur **Installer**.
3. Attendez que le conteneur démarre : l'intégration apparaît dans la liste.

## Configuration

Ouvrez l'onglet **Configuration** :

- **Prix** : avec ou sans la TVA néerlandaise de 21 % (avec par défaut).
- **Intervalle de rafraîchissement** : fréquence des requêtes à easyEnergy (15 minutes par défaut, 5 minutes minimum).
- **Tester la connexion** : interroge easyEnergy et affiche le prix actuel.

## Utilisation

Dans l'onglet Découverte, ajoutez les deux appareils :

- **easyEnergy electricity** : prix actuel, de l'heure suivante, moyen, le plus bas et le plus haut du jour, et prix de reprise (injection), en EUR/kWh.
- **easyEnergy gas** : prix actuel, de l'heure suivante et moyen du jour, en EUR/m³.

Les valeurs sont mises à jour chaque minute à partir des tarifs récupérés selon votre intervalle, et gardées en historique pour tracer des courbes. Les prix de l'électricité du lendemain sont en général publiés en milieu d'après-midi.

## Scènes et tableaux de bord

**Déclencheurs de scène**

- _Niveau de prix de l'électricité changé_ : l'heure en cours est bon marché, normale ou chère par rapport à la moyenne du jour (±10 %). Filtre sur le niveau ; variables : `level`, `price`, `average_price`.
- _Prix de demain publiés_ : variables `date`, `min_price`, `max_price`, `average_price`.

**Actions de scène**

- _Rafraîchir les prix_ : interroge easyEnergy maintenant (électricité ou gaz) ; sorties `price`, `average_price`, `level`.
- _Trouver l'heure d'électricité la moins chère_ : aujourd'hui ou demain ; sorties `hour` (HH:MM, heure d'Amsterdam), `price`, `average_price`.

**Widget** : _Prix de l'énergie_ affiche la courbe horaire d'aujourd'hui et de demain, les prix actuels de l'électricité et du gaz, le niveau de prix, l'heure la moins chère et un bouton de rafraîchissement.

## Aide

Une question ou un problème ? Posez-la sur le [forum de la communauté Gladys](https://community.gladysassistant.com) ou ouvrez une issue sur le [dépôt GitHub](https://github.com/gboulvin/gladys-easyenergy/issues).
