---
layout: layouts/legal.njk
permalink: /fr/confidentialite/
nav: privacy
title: "Confidentialité | Memoria Artis"
description: "Utilisation des données du site et du formulaire de contact : hébergement, messagerie, protection contre les envois automatisés et vos droits."
---

L’association Memoria Artis utilise les données décrites ci-dessous pour faire fonctionner ce site, traiter vos demandes et vous répondre. Pour toute question sur vos données, vous pouvez nous écrire à [{{ site.config.contactEmail }}](mailto:{{ site.config.contactEmail }}).

Dernière mise à jour : 1er décembre 2026.

## La consultation du site

Le site est hébergé par GitHub Pages. Lors d’une visite, GitHub enregistre l’adresse IP à des fins de sécurité, comme l’indique sa [documentation sur GitHub Pages](https://docs.github.com/en/pages/getting-started-with-github-pages/what-is-github-pages#data-collection).

Nous n’utilisons pas d’outil de mesure d’audience ni de publicité sur ce site. Les polices de caractères sont chargées depuis le site.

## Vos prises de contact

Lorsque vous nous écrivez, nous recevons les informations que vous choisissez de communiquer. Elles servent à comprendre votre proposition, à traiter votre demande et à suivre nos échanges.

{% if site.config.contactFormEnabled %}
Le formulaire demande votre nom, votre adresse e-mail, le sujet et le contenu de votre message. Le nom de votre atelier, entreprise ou organisation est facultatif. Ces informations sont transmises à un service Cloudflare, puis envoyées par une connexion chiffrée à la messagerie de l’association, chez Infomaniak. Votre adresse e-mail nous permet de vous répondre directement.

Le service du formulaire ne crée pas de base de données de messages et n’inscrit pas les textes saisis dans ses journaux applicatifs.

Vous pouvez aussi nous écrire directement par e-mail, sans utiliser le formulaire.
{% endif %}

Les messages reçus sont conservés dans la messagerie de l’association, hébergée en Suisse par Infomaniak. Leur conservation dépend du suivi nécessaire à votre demande et des éventuelles obligations légales applicables. Vous pouvez nous demander la suppression de vos échanges, sous réserve de ces obligations.

{% if site.config.contactFormEnabled %}
## La protection du formulaire

Cloudflare Turnstile se charge à l’ouverture de la page de contact pour distinguer les visiteurs des programmes automatisés. Il traite des signaux techniques, notamment l’adresse IP, les caractéristiques du navigateur et de la connexion, ainsi que le site consulté. Cloudflare décrit ces traitements dans sa [notice de confidentialité Turnstile](https://developers.cloudflare.com/turnstile/reference/turnstile-privacy-addendum/).

Le service de réception utilise aussi un identifiant calculé à partir de l’adresse IP et un compteur temporaire pour limiter les envois répétés. Les compteurs expirent après une minute ; ils ne contiennent pas le texte des messages.
{% endif %}

## Les prestataires et les lieux de traitement

- **GitHub** héberge le site et traite les données techniques liées à sa consultation. Voir la [politique de confidentialité de GitHub](https://docs.github.com/en/site-policy/privacy-policies/github-general-privacy-statement).
{% if site.config.contactFormEnabled %}
- **Cloudflare** assure la vérification Turnstile et le traitement du formulaire avant l’envoi du message. Voir la [politique de confidentialité de Cloudflare](https://www.cloudflare.com/privacypolicy/) et ses [conditions de traitement des données](https://www.cloudflare.com/cloudflare-customer-dpa/).
{% endif %}
- **Infomaniak** héberge la messagerie en Suisse. Voir les [informations sur son service de messagerie](https://www.infomaniak.com/en/ksuite/service-mail/ecosystem) et sa [politique de confidentialité](https://www.infomaniak.com/fr/cgv/politique-de-confidentialite).

GitHub{% if site.config.contactFormEnabled %} et Cloudflare exploitent{% else %} exploite{% endif %} une infrastructure internationale : certaines données peuvent être traitées hors de Suisse, notamment aux États-Unis. Leurs politiques précisent les lieux de traitement, les durées de conservation et les garanties applicables aux transferts. Ces prestataires indiquent notamment recourir au cadre de protection des données Suisse–États-Unis et, selon les transferts, à des clauses contractuelles types.

## Vos droits et vos demandes

Vous pouvez nous demander l’accès aux données qui vous concernent, leur rectification ou leur suppression dans les conditions prévues par la loi. Adressez votre demande à [{{ site.config.contactEmail }}](mailto:{{ site.config.contactEmail }}) en précisant les échanges concernés. Nous pouvons vous demander les informations nécessaires pour vérifier votre identité avant de vous communiquer des données.
