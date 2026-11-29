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

import{d as b}from"./chunk-7N5NFAIC.js";import{l as _}from"./chunk-RRXUDQIG.js";import{b as c,f as h}from"./chunk-GCYB5YZX.js";import{b as u}from"./chunk-Y5QCE4LD.js";import{e as S}from"./chunk-V7XFDMXL.js";function r(o,t){u.typeOf.object("ellipsoid",o),this._ellipsoid=o,this._cameraPosition=new c,this._cameraPositionInScaledSpace=new c,this._distanceToLimbInScaledSpaceSquared=0,S(t)&&(this.cameraPosition=t)}Object.defineProperties(r.prototype,{ellipsoid:{get:function(){return this._ellipsoid}},cameraPosition:{get:function(){return this._cameraPosition},set:function(o){let n=this._ellipsoid.transformPositionToScaledSpace(o,this._cameraPositionInScaledSpace),e=c.magnitudeSquared(n)-1;c.clone(o,this._cameraPosition),this._cameraPositionInScaledSpace=n,this._distanceToLimbInScaledSpaceSquared=e}}});var g=new c;r.prototype.isPointVisible=function(o){let n=this._ellipsoid.transformPositionToScaledSpace(o,g);return y(n,this._cameraPositionInScaledSpace,this._distanceToLimbInScaledSpaceSquared)};r.prototype.isScaledSpacePointVisible=function(o){return y(o,this._cameraPositionInScaledSpace,this._distanceToLimbInScaledSpaceSquared)};var w=new c;r.prototype.isScaledSpacePointVisiblePossiblyUnderEllipsoid=function(o,t){let n=this._ellipsoid,e,i;return S(t)&&t<0&&n.minimumRadius>-t?(i=w,i.x=this._cameraPosition.x/(n.radii.x+t),i.y=this._cameraPosition.y/(n.radii.y+t),i.z=this._cameraPosition.z/(n.radii.z+t),e=i.x*i.x+i.y*i.y+i.z*i.z-1):(i=this._cameraPositionInScaledSpace,e=this._distanceToLimbInScaledSpaceSquared),y(o,i,e)};r.prototype.computeHorizonCullingPoint=function(o,t,n){return E(this._ellipsoid,o,t,n)};var z=h.clone(h.UNIT_SPHERE);r.prototype.computeHorizonCullingPointPossiblyUnderEllipsoid=function(o,t,n,e){let i=q(this._ellipsoid,n,z);return E(i,o,t,e)};r.prototype.computeHorizonCullingPointFromVertices=function(o,t,n,e,i){return x(this._ellipsoid,o,t,n,e,i)};r.prototype.computeHorizonCullingPointFromVerticesPossiblyUnderEllipsoid=function(o,t,n,e,i,a){let s=q(this._ellipsoid,i,z);return x(s,o,t,n,e,a)};var O=[];r.prototype.computeHorizonCullingPointFromRectangle=function(o,t,n){u.typeOf.object("rectangle",o);let e=_.subsample(o,t,0,O),i=b.fromPoints(e);if(!(c.magnitude(i.center)<.1*t.minimumRadius))return this.computeHorizonCullingPoint(i.center,e,n)};var M=new c;function q(o,t,n){if(S(t)&&t<0&&o.minimumRadius>-t){let e=c.fromElements(o.radii.x+t,o.radii.y+t,o.radii.z+t,M);o=h.fromCartesian3(e,n)}return o}function E(o,t,n,e){u.typeOf.object("directionToPoint",t),u.defined("positions",n),S(e)||(e=new c);let i=T(o,t),a=0;for(let s=0,l=n.length;s<l;++s){let d=n[s],p=C(o,d,i);if(p<0)return;a=Math.max(a,p)}return I(i,a,e)}var m=new c;function x(o,t,n,e,i,a){u.typeOf.object("directionToPoint",t),u.defined("vertices",n),u.typeOf.number("stride",e),S(a)||(a=new c),e=e??3,i=i??c.ZERO;let s=T(o,t),l=0;for(let d=0,p=n.length;d<p;d+=e){m.x=n[d]+i.x,m.y=n[d+1]+i.y,m.z=n[d+2]+i.z;let f=C(o,m,s);if(f<0)return;l=Math.max(l,f)}return I(s,l,a)}function y(o,t,n){let e=t,i=n,a=c.subtract(o,e,g),s=-c.dot(a,e);return!(i<0?s>0:s>i&&s*s/c.magnitudeSquared(a)>i)}var R=new c,k=new c;function C(o,t,n){let e=o.transformPositionToScaledSpace(t,R),i=c.magnitudeSquared(e),a=Math.sqrt(i),s=c.divideByScalar(e,a,k);i=Math.max(1,i),a=Math.max(1,a);let l=c.dot(s,n),d=c.magnitude(c.cross(s,n,s)),p=1/a,f=Math.sqrt(i-1)*p;return 1/(l*p-d*f)}function I(o,t,n){if(!(t<=0||t===1/0||t!==t))return c.multiplyByScalar(o,t,n)}var P=new c;function T(o,t){return c.equals(t,c.ZERO)?t:(o.transformPositionToScaledSpace(t,P),c.normalize(P,P))}var U=r;export{U as a};
