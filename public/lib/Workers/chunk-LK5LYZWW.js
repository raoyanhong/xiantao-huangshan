/**
 * @license
 * Cesium - https://github.com/CesiumGS/cesium
 * Version 1.128
 *
 * Copyright 2011-2022 Cesium Contributors
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 * http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 *
 * Columbus View (Pat. Pend.)
 *
 * Portions licensed separately.
 * See https://github.com/CesiumGS/cesium/blob/main/LICENSE.md for full licensing details.
 */

import{b,c as f,j as y,k as C,l as G}from"./chunk-RRXUDQIG.js";import{a as c}from"./chunk-QJ75BJDL.js";import{a as s,b as x,c as d,d as R,e as I}from"./chunk-GCYB5YZX.js";import{a as w,b as p}from"./chunk-Y5QCE4LD.js";import{e as A}from"./chunk-V7XFDMXL.js";var J={NONE:0,TRIANGLES:1,LINES:2,POLYLINES:3},F=Object.freeze(J);var n={POINTS:c.POINTS,LINES:c.LINES,LINE_LOOP:c.LINE_LOOP,LINE_STRIP:c.LINE_STRIP,TRIANGLES:c.TRIANGLES,TRIANGLE_STRIP:c.TRIANGLE_STRIP,TRIANGLE_FAN:c.TRIANGLE_FAN};n.isLines=function(t){return t===n.LINES||t===n.LINE_LOOP||t===n.LINE_STRIP};n.isTriangles=function(t){return t===n.TRIANGLES||t===n.TRIANGLE_STRIP||t===n.TRIANGLE_FAN};n.validate=function(t){return t===n.POINTS||t===n.LINES||t===n.LINE_LOOP||t===n.LINE_STRIP||t===n.TRIANGLES||t===n.TRIANGLE_STRIP||t===n.TRIANGLE_FAN};var M=Object.freeze(n);function O(t){t=t??R.EMPTY_OBJECT,p.typeOf.object("options.attributes",t.attributes),this.attributes=t.attributes,this.indices=t.indices,this.primitiveType=t.primitiveType??M.TRIANGLES,this.boundingSphere=t.boundingSphere,this.geometryType=t.geometryType??F.NONE,this.boundingSphereCV=t.boundingSphereCV,this.offsetAttribute=t.offsetAttribute}O.computeNumberOfVertices=function(t){p.typeOf.object("geometry",t);let u=-1;for(let a in t.attributes)if(t.attributes.hasOwnProperty(a)&&A(t.attributes[a])&&A(t.attributes[a].values)){let o=t.attributes[a],e=o.values.length/o.componentsPerAttribute;if(u!==e&&u!==-1)throw new w("All attribute lists must have the same number of attributes.");u=e}return u};var Z=new I,q=new x,g=new f,v=[new I,new I,new I],K=[new s,new s,new s],$=[new s,new s,new s],tt=new x,et=new y,nt=new f,rt=new b;O._textureCoordinateRotationPoints=function(t,u,a,o){let e,V=G.center(o,Z),Y=I.toCartesian(V,a,q),D=C.eastNorthUpToFixedFrame(Y,a,g),_=f.inverse(D,g),E=K,m=v;m[0].longitude=o.west,m[0].latitude=o.south,m[1].longitude=o.west,m[1].latitude=o.north,m[2].longitude=o.east,m[2].latitude=o.south;let r=tt;for(e=0;e<3;e++)I.toCartesian(m[e],a,r),r=f.multiplyByPointAsVector(_,r,r),E[e].x=r.x,E[e].y=r.y;let B=y.fromAxisAngle(x.UNIT_Z,-u,et),j=d.fromQuaternion(B,nt),k=t.length,h=Number.POSITIVE_INFINITY,T=Number.POSITIVE_INFINITY,P=Number.NEGATIVE_INFINITY,l=Number.NEGATIVE_INFINITY;for(e=0;e<k;e++)r=f.multiplyByPointAsVector(_,t[e],r),r=d.multiplyByVector(j,r,r),h=Math.min(h,r.x),T=Math.min(T,r.y),P=Math.max(P,r.x),l=Math.max(l,r.y);let X=b.fromRotation(u,rt),i=$;i[0].x=h,i[0].y=T,i[1].x=h,i[1].y=l,i[2].x=P,i[2].y=T;let S=E[0],z=E[2].x-S.x,Q=E[1].y-S.y;for(e=0;e<3;e++){let N=i[e];b.multiplyByVector(X,N,N),N.x=(N.x-S.x)/z,N.y=(N.y-S.y)/Q}let U=i[0],W=i[1],H=i[2],L=new Array(6);return s.pack(U,L),s.pack(W,L,2),s.pack(H,L,4),L};var lt=O;export{F as a,M as b,lt as c};
