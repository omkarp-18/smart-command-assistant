$ErrorActionPreference = "Stop"

# Create directories if they don't exist
$webInfClasses = "WEB-INF\classes"
$webInfLib = "WEB-INF\lib"
$srcDir = "src"

if (!(Test-Path $webInfClasses)) { New-Item -ItemType Directory -Force -Path $webInfClasses | Out-Null }
if (!(Test-Path $webInfLib)) { New-Item -ItemType Directory -Force -Path $webInfLib | Out-Null }
if (!(Test-Path $srcDir)) { New-Item -ItemType Directory -Force -Path $srcDir | Out-Null }

# Dependencies to download
$gsonUrl = "https://repo1.maven.org/maven2/com/google/code/gson/gson/2.10.1/gson-2.10.1.jar"
$servletApiUrl = "https://repo1.maven.org/maven2/javax/servlet/javax.servlet-api/4.0.1/javax.servlet-api-4.0.1.jar"

$gsonJar = "$webInfLib\gson-2.10.1.jar"
$servletApiJar = "$webInfLib\javax.servlet-api-4.0.1.jar"

# Download Gson
if (!(Test-Path $gsonJar)) {
    Write-Host "Downloading Gson..."
    Invoke-WebRequest -Uri $gsonUrl -OutFile $gsonJar
}

# Download Servlet API (needed for compiling)
if (!(Test-Path $servletApiJar)) {
    Write-Host "Downloading Servlet API..."
    Invoke-WebRequest -Uri $servletApiUrl -OutFile $servletApiJar
}

# Find all Java files
$javaFiles = Get-ChildItem -Path $srcDir -Filter *.java -Recurse

if ($javaFiles.Count -eq 0) {
    Write-Host "No .java files found in $srcDir to compile."
    exit
}

# Build classpath
$classpath = "$webInfLib\*"

Write-Host "Compiling Java files..."
# Compile
$javaFilePaths = $javaFiles.FullName -join " "
$compileCmd = "javac -cp `"$classpath`" -d `"$webInfClasses`" $javaFilePaths"

Invoke-Expression $compileCmd

if ($LASTEXITCODE -eq 0) {
    Write-Host "Compilation successful. Classes are in $webInfClasses."
    Write-Host "You can now copy the entire 'smartcommand ai' folder into your Tomcat 'webapps' directory as a web application."
} else {
    Write-Host "Compilation failed."
}
