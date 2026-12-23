# AI prompts

This project was built with the help of Claude Code. The prompts are listed in order, in their
original Spanish, with an English translation. Local file paths are shortened to the file name.

## 1. Read the challenge

> @"DTP-L2_Tickets-Mantenimiento_ES.pdf" leelo bien eso tendremos q hacer, leelo detadallamente todo

*Translation: Read this carefully, this is what we will have to do. Read all of it in detail.*

**Result:** summary of the requirements, scoring and deadlines, and a first stack proposal.

## 2. Choose the stack

> crep q prefiero el java springboot y ya react de frontend

*Translation: I think I prefer Java Spring Boot, and React for the frontend.*

**Result:** Spring Boot is not in the allowed stack, so ASP.NET Core (C#) was proposed instead.

## 3. Confirm the backend

> Sí, con C#

*Translation: Yes, with C#.*

**Result:** database scripts, sequence diagrams, data model and architecture document.

## 4. Install the tools and build the backend

> Sí, instálalos

*Translation: Yes, install them.* (Answer to: "Shall I download and install .NET SDK 10 and MySQL 8.4?")

**Result:** local MySQL database, tested stored procedures, and the ASP.NET Core API with unit and
end-to-end tests.

## 5. Publish the first version

> si haz los primeros commtis y subelos a github

*Translation: Yes, make the first commits and push them to GitHub.*

**Result:** README and the first commits of the repository.

## 6. Choose the repository visibility

> Público (Recomendado)

*Translation: Public (Recommended).* (Answer to: "Shall I create the repository as public or private?")

**Result:** public repository on GitHub.

## 7. Check the progress

> q dia hiciste?¡

*Translation: Which day have you done?*

**Result:** progress summary against the challenge deadlines.

## 8. Build the frontend

> bueno sige con el dia 2

*Translation: OK, continue with day 2.*

**Result:** React frontend connected to the API: ticket form, board, filters, ticket detail and history.

## 9. Review the submission form

> [The five links requested by the submission form: repository, deployed application, sequence
> diagram, ERD and interface prototype] de todo eso q se puede hacer

*Translation: Of all that, what can be done?*

**Result:** list of the links that are ready and the ones still missing.

## 10. Update the repository

> ah actualiza los commits  en el github q aparezcvana

*Translation: Update the commits on GitHub so that they show up.*

**Result:** check that every commit is on GitHub, and this update of the prompt log.

## 11. Improve the sequence diagrams

> https://github.com/Aryanutkarsh/SeeCode necesito que los diagrmas de sequencia se vean mas humanos
> y profesionales

*Translation: I need the sequence diagrams to look more human and professional.* (With a link to the
SeeCode diagram tool.)

**Result:** three sequence diagrams made with SeeCode, with plain wording and the colors of the app.

## 12. Update the list of links

> [The previous list of links for the submission form] actualiza esto entonces

*Translation: Update this, then.*

**Result:** updated list with the new repository name.

## 13. Improve the data model diagram

> [Screenshot of the data model diagram on GitHub] ta feo hazlo como el diagrama de secuencia ese tipo
> de diseño

*Translation: It's ugly. Make it like the sequence diagram, with that type of design.*

**Result:** data model diagram made with SeeCode, in the same style as the sequence diagrams.

## 14. Deploy the application

> Enlace a la Aplicación Desplegada (URL Pública): Desarrollo desplegado. URL pública de la aplicación
> funcionando de punta a punta.

*Translation: Link to the deployed application (public URL): deployed development. Public URL of the
application working end to end.*

> espera mecesito crear algo?

*Translation: Wait, do I need to create something?*

> listo ya la cree

*Translation: Done, I created it.* (The Railway account.)

**Result:** one container for the frontend and the API, deployed on Railway with a MySQL database.

## 15. Create the interface mockup

> Haz el mockup

*Translation: Make the mockup.*

**Result:** annotated mockup of the board, the ticket detail, the error messages and the phone view.
