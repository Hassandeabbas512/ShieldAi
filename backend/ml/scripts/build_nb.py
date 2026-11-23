import json, os

def md(s): return {"cell_type":"markdown","metadata":{},"source":[s]}
def code(s): return {"cell_type":"code","metadata":{},"execution_count":None,"outputs":[],"source":[s]}

# fmt: off
C0 = "import torch\nprint(chr(67)+chr(85)+chr(68)+chr(65)+chr(58), torch.cuda.is_available())\nif torch.cuda.is_available():\n    print(chr(71)+chr(80)+chr(85)+chr(58), torch.cuda.get_device_name(0))\nelse:\n    raise SystemExit(chr(78)+chr(111)+chr(32)+chr(71)+chr(80)+chr(85))"

print("Building notebook...")
# The notebook cells are defined in build_nb_content.py which is imported below
# This stub just prints a message - see build_nb_full.py for the real implementation
print("Stub - run build_nb_full.py")