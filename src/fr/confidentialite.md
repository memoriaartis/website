---
layout: layouts/legal.njk
permalink: /fr/confidentialite/
nav: privacy
title: "Confidentialité | Memoria Artis"
description: "Données du site et du formulaire : finalités, destinataires, protection et vos droits."
---

{% if not site.production %}
**Brouillon — conservation et conditions de traitement chez les prestataires à confirmer avant publication.**
{% endif %}

## Responsable et contact

{% if site.config.publisherName %}
Le responsable du traitement est {{ site.config.publisherName }}, {% if site.config.publisherAddress %}{{ site.config.publisherAddress }}{% else %}{{ site.config.publisherLocality }}{% endif %}.
{% else %}
{% if not site.production %}
**À compléter avant publication : identité et adresse postale du responsable du traitement pour le site Memoria Artis.**
{% endif %}
{% endif %}

Pour toute question ou demande concernant vos données, [écrivez-nous par e-mail](#adresse-email).

## Consultation du site

GitHub Pages héberge ce site. GitHub enregistre les adresses IP des visiteurs pour sa sécurité, selon sa [documentation](https://docs.github.com/en/pages/getting-started-with-github-pages/what-is-github-pages#data-collection) et sa [politique de confidentialité](https://docs.github.com/en/site-policy/privacy-policies/github-general-privacy-statement).

Le site ne comporte pas d’outil de mesure d’audience ni de publicité. Les polices sont servies localement.

## Vos messages

Nous utilisons vos messages pour comprendre votre proposition, traiter votre demande et vous répondre. Vous pouvez [nous contacter](/fr/contact/) par formulaire ou par e-mail.

{% if site.config.contactFormEnabled %}
Le formulaire exige votre nom, votre adresse e-mail, un sujet et un message. Le nom de votre atelier, entreprise ou organisation est facultatif.

Les informations passent par un service Cloudflare Workers, puis sont envoyées par une connexion SMTP chiffrée à la boîte de contact de Memoria Artis chez Infomaniak. Votre adresse sert d’adresse de réponse. Le traitement est destiné aux personnes qui suivent les demandes pour Memoria Artis et aux prestataires qui assurent cet acheminement.

Le programme du formulaire n’enregistre pas les messages dans une base de données et ne journalise pas leur contenu. Les messages reçus sont conservés dans la boîte de contact.

{% if not site.production %}
**À confirmer : personnes habilitées, durée de conservation, règles de suppression et sauvegardes de cette messagerie.**
{% endif %}
{% else %}
Les informations que vous communiquez par e-mail sont reçues dans la boîte de contact.
{% if not site.production %}
**À confirmer : personnes habilitées, durée de conservation, règles de suppression et sauvegardes.**
{% endif %}
{% endif %}

{% if site.config.contactFormEnabled %}
## Protection du formulaire

Turnstile se charge à l’ouverture de la page de contact. Cloudflare traite notamment l’adresse IP, des caractéristiques du navigateur et de la connexion et l’origine du site, pour détecter les robots. Cloudflare utilise aussi ces signaux pour améliorer Turnstile, comme l’explique sa [notice spécifique](https://developers.cloudflare.com/turnstile/reference/turnstile-privacy-addendum/).

Le service de réception utilise l’adresse IP comme clé pour limiter les envois répétés sur une fenêtre de 60 secondes. Cette fenêtre ne fixe pas une durée de conservation des données par Cloudflare.
{% endif %}

## Stockage technique et prestataires

Le code propre au site ne dépose pas de cookie et n’enregistre pas les saisies dans le stockage local du navigateur.

{% if not site.production %}
Les traitements et éventuels cookies des services de sécurité dépendent de leur configuration ; ils restent à vérifier sur le service déployé.
{% endif %}

{% if site.config.contactFormEnabled %}
Les paramètres du dépôt désactivent les journaux d’observation du service de formulaire.
{% endif %}
{% if not site.production %}
Les journaux techniques des prestataires, leurs durées de conservation et les réglages effectifs des comptes restent à confirmer.
{% endif %}

Consultez les politiques de [GitHub](https://docs.github.com/en/site-policy/privacy-policies/github-general-privacy-statement), {% if site.config.contactFormEnabled %}de [Cloudflare](https://www.cloudflare.com/privacypolicy/) et {% endif %}d’[Infomaniak](https://www.infomaniak.com/fr/cgv/politique-de-confidentialite).

Infomaniak indique que son [Service Mail est hébergé en Suisse](https://www.infomaniak.com/fr/ksuite/service-mail/ecosysteme).

GitHub déclare participer au cadre de protection des données Suisse–États-Unis pour les transferts qu’il couvre.

{% if site.config.contactFormEnabled %}
Cloudflare indique dans sa politique générale un stockage principalement aux États-Unis et dans l’Espace économique européen, avec des traitements possibles dans d’autres pays. Il déclare participer au cadre de protection des données Suisse–États-Unis pour les transferts qu’il couvre.
{% endif %}

{% if not site.production %}
**À confirmer avant publication : pays destinataires et garanties effectivement applicables aux services et aux comptes utilisés ici.** Les déclarations générales des prestataires ne remplacent pas cette vérification.
{% endif %}

## Vos droits

Vous pouvez demander l’accès à vos données, leur rectification ou leur suppression, dans les conditions prévues par la loi. [Contactez-nous par e-mail](#adresse-email) en précisant les échanges concernés. Nous pouvons demander les informations nécessaires pour vérifier votre identité. Vous pouvez également vous adresser au [Préposé fédéral à la protection des données et à la transparence](https://www.edoeb.admin.ch/fr).
