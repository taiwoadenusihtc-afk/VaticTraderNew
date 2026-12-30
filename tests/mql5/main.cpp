#include <vector>
#include <string>
#include <cmath>
#include <cfloat>
#include <cstdio>
#include <algorithm>
#include <iostream>
#include <fstream>
#include <sstream>
#define EMPTY_VALUE DBL_MAX
#define M_PI_ 3.14159265358979323846
#ifndef M_PI
#define M_PI M_PI_
#endif
inline bool MathIsValidNumber(double x){return std::isfinite(x);}
inline double MathAbs(double x){return fabs(x);}
inline double MathMax(double a,double b){return a>b?a:b;}
inline double MathMin(double a,double b){return a<b?a:b;}
inline double MathSqrt(double x){return sqrt(x);}
inline double MathExp(double x){return exp(x);}
inline double MathLog(double x){return log(x);}
inline double MathLog10(double x){return log10(x);}
inline double MathPow(double a,double b){return pow(a,b);}
inline double MathFloor(double x){return floor(x);}
inline double MathRound(double x){return x<0?-floor(-x+0.5):floor(x+0.5);}
inline double MathArctan(double x){return atan(x);}
inline int StringFind(const std::string&s,const std::string&t){size_t p=s.find(t);return p==std::string::npos?-1:(int)p;}
inline std::string StringSubstr(const std::string&s,int a,int n=-1){return n<0?s.substr(a):s.substr(a,n);}
inline long StringToInteger(const std::string&s){return atol(s.c_str());}

int vtN=0;
#include "lib.cpp"
int main(int argc,char**argv){
  std::ifstream in(argv[1]); int nb; in>>nb; std::vector<double> O(nb),H(nb),L(nb),C(nb),V(nb);
  for(int i=0;i<nb;i++) in>>O[i]>>H[i]>>L[i]>>C[i]>>V[i];
  std::ifstream rq(argv[2]); std::string id,vs; int op; double val; int ncut; rq>>ncut; std::vector<int> cuts(ncut); for(auto&c:cuts) rq>>c;
  while(rq>>id>>op>>val>>vs){ if(vs=="-") vs="";
    printf("%s %d %g", id.c_str(), op, val);
    for(int k:cuts){ vtO.assign(O.begin(),O.begin()+k); vtH.assign(H.begin(),H.begin()+k); vtL.assign(L.begin(),L.begin()+k); vtC.assign(C.begin(),C.begin()+k); vtV.assign(V.begin(),V.begin()+k); vtN=k; printf(" %d", VT_Eval(id,op,val,vs)); }
    printf("\n"); }
}
