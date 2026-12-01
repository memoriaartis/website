---
layout: layouts/legal.njk
permalink: /fr/confidentialite/
nav: privacy
title: "Confidentialité | Memoria Artis"
description: "Informations sur l’utilisation des données transmises à Memoria Artis."
---

Cette page explique comment les informations que vous nous transmettez sont utilisées lorsque vous contactez Memoria Artis.

## Les informations transmises

Lorsque vous nous contactez, nous recevons les informations que vous choisissez de nous communiquer, notamment votre nom, votre adresse e-mail et le contenu de votre message. Elles servent à traiter votre demande et à vous répondre.

## La messagerie

Les messages adressés à Memoria Artis sont reçus dans la messagerie de l’association, hébergée par Infomaniak.

{% if site.config.contactFormEnabled %}
## Le formulaire de contact

Le formulaire transmet votre nom, votre adresse e-mail, le nom de votre atelier ou organisation si vous le renseignez, le sujet et le contenu du message à un service Cloudflare. Le message est ensuite envoyé dans la messagerie de l’association par Infomaniak.

Le formulaire utilise Cloudflare Turnstile pour limiter les envois automatisés. Vous pouvez aussi nous écrire directement par e-mail, sans utiliser le formulaire.
{% endif %}
