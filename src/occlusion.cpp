// CPU contact shading for the downloadable model. Scene units are metres.
#include <embree4/rtcore.h>
#include <cmath>
#include <vector>
#include <cstdio>
#include <cstdlib>
#include <cstdint>
#include <algorithm>
struct V{
  float x,y,z;
  V operator+(V b) const {return {x+b.x,y+b.y,z+b.z};}
  V operator*(float s) const {return {x*s,y*s,z*s};}
  float dot(V b) const {return x*b.x+y*b.y+z*b.z;}
  V unit()const{return (*this)*(1/sqrtf(std::max(dot(*this),0.0000001f)));}
  V cross(V b) const {return {y*b.z-z*b.y,z*b.x-x*b.z,x*b.y-y*b.x};}
};
int main(int argc,char**argv){
 int n,k,ns=atoi(argv[1]); auto f=fopen("scratch/scene.bin","rb");
 fread(&n,4,1,f);fread(&k,4,1,f);
 std::vector<V> p(n),normal(n);
 std::vector<unsigned> ids(k);std::vector<unsigned char> ao(n);
 fread(p.data(),12,n,f);fread(normal.data(),12,n,f);fread(ids.data(),4,k,f);fclose(f);
 RTCDevice d=rtcNewDevice(NULL);auto sc=rtcNewScene(d);auto g=rtcNewGeometry(d,RTC_GEOMETRY_TYPE_TRIANGLE);
 rtcSetSharedGeometryBuffer(g,RTC_BUFFER_TYPE_VERTEX,0,RTC_FORMAT_FLOAT3,p.data(),0,12,n);
 rtcSetSharedGeometryBuffer(g,RTC_BUFFER_TYPE_INDEX,0,RTC_FORMAT_UINT3,ids.data(),0,12,k/3);
 rtcCommitGeometry(g);rtcAttachGeometry(sc,g);rtcReleaseGeometry(g);rtcCommitScene(sc);
 std::vector<V> hemi;
 for(int i=0;i<ns;i++){
   float t=(i+.5f)/ns, ang=2.39996323f*i;
   hemi.push_back({sqrtf(t)*cosf(ang),sqrtf(1-t),sqrtf(t)*sinf(ang)});
 }
 #pragma omp parallel for schedule(dynamic,256)
 for(int i=0;i<n;i++){
   V y=normal[i].unit(),x=(fabs(y.x)<.85?V{1,0,0}:V{0,0,1}).cross(y).unit(),z=x.cross(y);
   V o=p[i]+y*.011f;
   RTCRay r={};r.org_x=o.x;r.org_y=o.y;r.org_z=o.z;r.tnear=.003f;r.mask=-1;
   int count=0,j=0;
   for(auto v:hemi){
     V dir=x*v.x+y*v.y+z*v.z;r.dir_x=dir.x;r.dir_y=dir.y;r.dir_z=dir.z;
     r.tfar=(j++%3==0)?.34f:1.85f;rtcOccluded1(sc,&r);count+=r.tfar<0;
   }
   ao[i]=std::clamp(int(255.f-202.f*count/ns),0,255);
 }
 f=fopen("scratch/ao.bin","wb");fwrite(ao.data(),1,n,f);fclose(f);
 rtcReleaseScene(sc);rtcReleaseDevice(d);
}
