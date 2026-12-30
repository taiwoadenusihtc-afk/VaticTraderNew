#!/bin/sh
# Logic check of the MQL5 export library: compiles the library as C++ (through a thin shim for the MQL5 functions)
# and compares its answers with the app's own indicator code on synthetic bars. Needs g++ and node.
# This does NOT run MetaEditor: it proves the maths and rule logic, not MQL5 syntax.
set -e
cd "$(dirname "$0")"
python3 conv.py
sed -i 's/^int vtN = 0;$//' lib.cpp
g++ -O1 -std=c++17 -w main.cpp -o t
node gen.js && ./t bars.txt req.txt > out.txt && node cmp.js
DENSE=1 node gen.js && ./t bars.txt req.txt > out.txt && node cmp.js
rm -f t lib.cpp bars.txt req.txt out.txt cases.json
