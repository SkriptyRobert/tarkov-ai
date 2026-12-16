$ErrorActionPreference='Stop'
$root=Join-Path $PWD '.asset-cache'
$names='portable_generator','exterior_aircon_unit','metal_tool_chest','industrial_storage_cart','old_military_compressor','flood_lights','utility_box_02','drill_press_01','fire_hydrant'
$names | ForEach-Object -Parallel {
 $id=$_
 $dir=Join-Path $using:root $id
 New-Item -ItemType Directory -Force -Path "$dir/textures" | Out-Null
 try {
 $info=(Invoke-RestMethod "https://api.polyhaven.com/files/$id" -UserAgent 'Sever17-asset-importer/1.0').gltf.'1k'.gltf
 if(!$info.url){throw 'missing gltf'}
 $files=@{$("$id.gltf")=$info}
 foreach($entry in $info.include.PSObject.Properties){$files[$entry.Name]=$entry.Value}
 foreach($name in $files.Keys){
  $file=$files[$name]
  if($name -notmatch '^(textures/)?[a-zA-Z0-9_-]+\.(jpg|png|bin|gltf)$' -or $file.url -notmatch '^https://dl\.polyhaven\.org/'){throw "Unexpected file $name"}
  $dst=Join-Path $dir $name
  if(!(Test-Path $dst) -or (Get-FileHash $dst -Algorithm MD5).Hash -ne $file.md5){Invoke-WebRequest -Uri $file.url -OutFile $dst -UserAgent 'Sever17-asset-importer/1.0' -MaximumRetryCount 1}
  if((Get-FileHash $dst -Algorithm MD5).Hash -ne $file.md5){throw "Invalid hash $name"}
 }
 Set-Content "$dir/verified" $id
 "OK $id"
 }catch{"FAIL $id $_"}
} -ThrottleLimit 4
