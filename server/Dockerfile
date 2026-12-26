FROM node:14-alpine

WORKDIR /server

ENV PORT=3100

EXPOSE 3100 9222

COPY package.json yarn.lock ./

RUN yarn --silent --frozen-lockfile

COPY . .

CMD ["yarn", "run", "watch"]
