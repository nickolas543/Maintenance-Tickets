# Builds the frontend and the API into one image, so both share the same public URL.

FROM node:24-alpine AS frontend
WORKDIR /src
COPY frontend/package.json frontend/package-lock.json ./
RUN npm ci
COPY frontend/ ./
RUN npm run build

FROM mcr.microsoft.com/dotnet/sdk:10.0 AS backend
WORKDIR /src
COPY backend/src/MaintenanceTickets.Api/MaintenanceTickets.Api.csproj ./
RUN dotnet restore
COPY backend/src/MaintenanceTickets.Api/ ./
RUN dotnet publish --no-restore -c Release -o /app

FROM mcr.microsoft.com/dotnet/aspnet:10.0
WORKDIR /app
COPY --from=backend /app ./
COPY --from=frontend /src/dist ./wwwroot
USER $APP_UID
ENTRYPOINT ["dotnet", "MaintenanceTickets.Api.dll"]
