import re
src=open('../../tools/ext_mql5.txt').read()
# drop the two MT5-only functions
def cut(name,s):
    i=s.index(name); j=s.index('\n}\n',i)+3; return s[:i]+s[j:]
src=cut('bool VT_NewBar',src); src=cut('bool VT_Load',src)
src=re.sub(r'double &(\w+)\[\]',r'std::vector<double>& \1',src)
def decl(m):
    names=[x.strip().rstrip('[]') for x in m.group(1).split(',')]
    return 'std::vector<double> '+', '.join(names)+';'
src=re.sub(r'\bdouble\s+((?:\w+\[\]\s*,\s*)*\w+\[\])\s*;',decl,src)
src=re.sub(r'ArraySize\((\w+)\)',r'((int)\1.size())',src)
src=re.sub(r'ArrayResize\((\w+),\s*([^;]*?)\);',r'\1.resize(\2);',src)
src=src.replace('string ','std::string ')
open('lib.cpp','w').write(src)
