FROM oven/bun:1 AS build

WORKDIR /workspace

COPY package.json bun.lock ./
RUN bun install --frozen-lockfile

COPY . .
ARG VITE_API_BASE_URL
ENV VITE_API_BASE_URL=$VITE_API_BASE_URL
RUN bun --bun run build

FROM oven/bun:1

WORKDIR /workspace
COPY --from=build /workspace/package.json ./package.json
COPY --from=build /workspace/node_modules ./node_modules
COPY --from=build /workspace/dist ./dist

EXPOSE 5173
CMD ["bun", "run", "preview", "--host", "0.0.0.0", "--port", "5173"]
