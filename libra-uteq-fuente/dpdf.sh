ls dp/*.pptx | xargs -P 4 -I{} sh -c 'f={}; n=$(basename $f .pptx); soffice -env:UserInstallation=file:///tmp/lo_$n --headless --convert-to pdf --outdir dp $f >/dev/null 2>&1; rm -rf /tmp/lo_$n'
