# Environment

## Config Hosts
- Open `C:\Windows\System32\drivers\etc` with admin right
- Add following row: `127.0.0.1 local.svg-2m.com`

## Install chocolatey
- Open powershell will admin right
- Run following script:

```sh
Set-ExecutionPolicy AllSigned
Set-ExecutionPolicy Bypass -Scope Process -Force; [System.Net.ServicePointManager]::SecurityProtocol = [System.Net.ServicePointManager]::SecurityProtocol -bor 3072; iex ((New-Object System.Net.WebClient).DownloadString('https://chocolatey.org/install.ps1')) 
```

## Install mkcert
```sh
choco install mkcert
```

## Install CA
```sh
mkcert -install
```

## Config SSL
```sh
mkcert local.svg-2m.com
```

See the key files location in `C:\Windows\System32`