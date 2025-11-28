## Documentation

http://website-starter-docs.ab.videinfra.net/

## Usage
Make sure Node is installed.
Currently supports versions from 14.x to 16.x


#### Install Dependencies
Run following command

```
cd html
npm install
```

#### Build production files:
Run following command  
All public files needed for website are generated into /html/public folder

```
cd html
npm run production
```

which is an alias of 
```
cd html
npm run build
```

#### Build development files:
Run following commands to watch automatically watch for changes
and recompile files and to start a dev server

```
cd html
npm run development
```
which is an alias of 
```
cd html
npm run watch
```

### Install SSL certificate for dev server

#### OSX / Linux:
To install root certificate for localhost run `npm run install-certificate`.  
It will ask for a password to install it because it installs it as root certificate.

#### Windows:
1. Open `html/config/ssl/` folder and double click on `website-starter-localhost.cer`
2. On tab General click `Install Certificate...` button
3. Choose `Store Location`: `Local Machine` (will require a password)
4. Choose `Place all certificates in the folllowing store`: `Trusted Root Certification Authorities`
5. Close and reopen browser

#### Run tests
Run following command  
Runs JS tests, checks code style

```
cd html
npm run test
```
