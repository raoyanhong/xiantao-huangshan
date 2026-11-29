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

import{a as T}from"./chunk-P2K557DQ.js";import"./chunk-GXRKCH4E.js";import{a as l}from"./chunk-BEMZNFOE.js";import"./chunk-G7YCRUTN.js";import"./chunk-75PB2YT6.js";import"./chunk-YLXO2GKA.js";import"./chunk-TS66MK6F.js";import{a as L}from"./chunk-DZU4FL54.js";import"./chunk-4ENSZM6I.js";import{a as G}from"./chunk-QO4H5XIX.js";import{a as C}from"./chunk-GFSCIMQ5.js";import"./chunk-UFYFSCO3.js";import"./chunk-7PP6IXCW.js";import"./chunk-HFQNX2OP.js";import"./chunk-6FCO2PZW.js";import{a as b}from"./chunk-7VVJG3HN.js";import{a as w}from"./chunk-YYAXTQCW.js";import{a as O}from"./chunk-E6IGD2E5.js";import{b as k,c as d}from"./chunk-LK5LYZWW.js";import{d as H}from"./chunk-7N5NFAIC.js";import"./chunk-RRXUDQIG.js";import{a as g}from"./chunk-KGIGJVHC.js";import"./chunk-QJ75BJDL.js";import"./chunk-SAZKQEJR.js";import{b as y,d as u,f as P}from"./chunk-GCYB5YZX.js";import"./chunk-A2I2JVC3.js";import{b as m}from"./chunk-Y5QCE4LD.js";import{e as f}from"./chunk-V7XFDMXL.js";function E(o){let e=o.length,t=new Float64Array(e*3),i=b.createTypedArray(e,e*2),r=0,a=0;for(let n=0;n<e;n++){let p=o[n];t[r++]=p.x,t[r++]=p.y,t[r++]=p.z,i[a++]=n,i[a++]=(n+1)%e}let s=new w({position:new O({componentDatatype:g.DOUBLE,componentsPerAttribute:3,values:t})});return new d({attributes:s,indices:i,primitiveType:k.LINES})}function c(o){o=o??u.EMPTY_OBJECT;let e=o.polygonHierarchy;m.defined("options.polygonHierarchy",e),this._polygonHierarchy=e,this._workerName="createCoplanarPolygonOutlineGeometry",this.packedLength=l.computeHierarchyPackedLength(e,y)+1}c.fromPositions=function(o){o=o??u.EMPTY_OBJECT,m.defined("options.positions",o.positions);let e={polygonHierarchy:{positions:o.positions}};return new c(e)};c.pack=function(o,e,t){return m.typeOf.object("value",o),m.defined("array",e),t=t??0,t=l.packPolygonHierarchy(o._polygonHierarchy,e,t,y),e[t]=o.packedLength,e};var v={polygonHierarchy:{}};c.unpack=function(o,e,t){m.defined("array",o),e=e??0;let i=l.unpackPolygonHierarchy(o,e,y);e=i.startingIndex,delete i.startingIndex;let r=o[e];return f(t)||(t=new c(v)),t._polygonHierarchy=i,t.packedLength=r,t};c.createGeometry=function(o){let e=o._polygonHierarchy,t=e.positions;if(t=L(t,y.equalsEpsilon,!0),t.length<3||!T.validOutline(t))return;let r=l.polygonOutlinesFromHierarchy(e,!1);if(r.length===0)return;let a=[];for(let p=0;p<r.length;p++){let _=new G({geometry:E(r[p])});a.push(_)}let s=C.combineInstances(a)[0],n=H.fromPoints(e.positions);return new d({attributes:s.attributes,indices:s.indices,primitiveType:s.primitiveType,boundingSphere:n})};var h=c;function A(o,e){return f(e)&&(o=h.unpack(o,e)),o._ellipsoid=P.clone(o._ellipsoid),h.createGeometry(o)}var Z=A;export{Z as default};
