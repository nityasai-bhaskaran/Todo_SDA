FROM node:20-alpine

# Create app directory
WORKDIR /usr/src/app

# Install app dependencies
COPY package*.json ./
RUN npm install --production

# Bundle app source
COPY . .

# Ensure users.json/tasks.json are not copied as they are legacy
RUN rm -f users.json tasks.json user.json

EXPOSE 3001

CMD [ "npm", "start" ]
