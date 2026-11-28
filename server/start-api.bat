@echo off
cd /d D:\contest\server
for /l %%i in (1,1,30) do (
  powershell -NoProfile -Command "$c=New-Object Net.Sockets.TcpClient; try{$c.Connect('127.0.0.1',3306);exit 0}catch{exit 1}finally{$c.Dispose()}" >nul 2>&1
  if not errorlevel 1 goto run
  timeout /t 2 /nobreak >nul
)
:run
start "" /b java -jar "D:\contest\server\eating-api\target\eating-api-1.0.0.jar"
