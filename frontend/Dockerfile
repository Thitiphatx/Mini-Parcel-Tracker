FROM oven/bun:1 AS build

WORKDIR /workspace

COPY package.json bun.lock ./
RUN bun install --frozen-lockfile

COPY . .

RUN bun --bun run build

FROM oven/bun:1

WORKDIR /workspace
COPY --from=build /workspace/dist ./dist
COPY server.ts ./server.ts

EXPOSE 5173
CMD ["bun", "run", "server.ts"]
