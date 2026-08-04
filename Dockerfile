FROM apify/actor-node:18

COPY package*.json ./

RUN npm --quiet ci --only=production

COPY . ./

CMD ["npm", "start"]
