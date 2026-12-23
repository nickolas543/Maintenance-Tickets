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
