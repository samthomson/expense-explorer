FROM node:14-alpine

WORKDIR /client

EXPOSE 3000

COPY package.json yarn.lock ./

RUN yarn --silent --frozen-lockfile

COPY . .

CMD ["yarn", "run", "start"]
