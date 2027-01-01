set -e; export NODE_PATH=/opt/node-tools/node_modules
python3 libro.py
for k in 1 2; do for n in Alumno Docente; do node libro.cjs GERALDMED_TAMP_Manual_$n.html GERALDMED_TAMP_Manual_$n.pdf & done; wait
for n in Alumno Docente; do python3 pags.py GERALDMED_TAMP_Manual_$n.pdf pag_Manual_$n.json; done; python3 libro.py; done
