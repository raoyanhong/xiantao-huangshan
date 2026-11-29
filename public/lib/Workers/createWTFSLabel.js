define(["./createTaskProcessorWorker"], function (createTaskProcessorWorker) {
    "use strict";

    let LabelStyle = {
        FILL: 0,
        OUTLINE: 1,
        FILL_AND_OUTLINE: 2,
    };

    let HorizontalOrigin = {
        CENTER: 0,
        LEFT: 1,
        RIGHT: -1,
    };

    let VerticalOrigin = {
        CENTER: 0,
        BOTTOM: 1,
        BASELINE: 2,
        TOP: -1,
    };

    function defaultValue(a, b) {
        if (a !== undefined && a !== null) {
            return a;
        }
        return b;
    }

    function Color(red, green, blue, alpha) {
        this.red = defaultValue(red, 1);
        this.green = defaultValue(green, 1);
        this.blue = defaultValue(blue, 1);
        this.alpha = defaultValue(alpha, 1);
    }

    Color.floatToByte = function (number) {
        return number === 1 ? 255 : (number * 256) | 0;
    };

    Color.toCssColorString = function (color) {
        const red_ = Color.floatToByte(color.red);
        const green_ = Color.floatToByte(color.green);
        const blue_ = Color.floatToByte(color.blue);
        const alpha_ = color.alpha;
        if (alpha_ === 1) {
            return `rgb(${red_},${green_},${blue_})`;
        }
        return `rgba(${red_},${green_},${blue_},${alpha_})`;
    };

    self._sprite = {};
    function createWTFSLabel(packedParameters, transferableObjects) {
        var data = packedParameters;
        if (data.type === "ico_img") {
            let { spriteJson: json, imageBitmap } = data;
            const result = {};
            const imageData = getImageData(imageBitmap);
            for (const id in json) {
                const { width, height, x, y, sdf, pixelRatio } = json[id];
                const data = new RGBAImage({
                    width,
                    height,
                });
                RGBAImage.copy(
                    imageData,
                    data,
                    {
                        x,
                        y,
                    },
                    {
                        x: 0,
                        y: 0,
                    },
                    {
                        width,
                        height,
                    }
                );
                result[id] = {
                    data,
                    pixelRatio,
                    sdf,
                };
            }
            self._sprite = result;
            return;
        }
        if (data.type === "draw_canvas") {
            let styleOpt = data.styleOpt;
            let promise = drawCanvas(styleOpt);
            return promise.then((canvas) => {
                let bitmap = canvas.transferToImageBitmap();
                transferableObjects.push(bitmap);
                return {
                    type: "draw_canvas",
                    bitmap: bitmap,
                };
            });
        }
    }

    function drawCanvas(styleOpt) {
        let version = styleOpt.version;
        let label = styleOpt.label;
        let billboard = styleOpt.billboard;

        if (billboard && billboard.image != null) {
            if (parseInt(version) >= 3) {
                return new Promise((resolve, reject) => {
                    let symbolID = billboard.image;
                    let img = getIcoImg(symbolID);
                    billboard.img = img;
                    let canvas = drawCanvas_(styleOpt);
                    resolve(canvas);
                });
            } else {
                let requestParameters = {
                    url: billboard.image,
                    headers: {
                        accept: "image/webp,*/*",
                    },
                };
                return getImage(requestParameters).then((imageBitmap) => {
                    let width = billboard.width;
                    let height = billboard.height;
                    if (!width) {
                        width = imageBitmap.width;
                    }
                    if (!height) {
                        height = imageBitmap.height;
                    }
                    billboard.width = width;
                    billboard.height = height;
                    billboard.img = imageBitmap;

                    return drawCanvas_(styleOpt);
                });
            }
        } else {
            return new Promise(function (resolve, reject) {
                let canvas = drawCanvas_(styleOpt);
                resolve(canvas);
            });
        }
    }

    function drawCanvas_(styleOpt) {
        let canvas = createCanvas(styleOpt);
        let context = canvas.getContext("2d");
        let label = styleOpt.label;
        let billboard = styleOpt.billboard;
        let fontStyle = label ? label.fontStyle : undefined;
        if (billboard) {
            let { scale, width, height, img, verticalOrigin, horizontalOrigin, pixelOffset } = billboard;
            width *= scale;
            height *= scale;
            let x = canvas.width / 2,
                y = canvas.height / 2;
            if (horizontalOrigin == HorizontalOrigin.CENTER) {
                if (verticalOrigin == VerticalOrigin.CENTER) {
                } else if (verticalOrigin == VerticalOrigin.TOP) {
                    y += height / 2;
                } else if (verticalOrigin == VerticalOrigin.BOTTOM || verticalOrigin == VerticalOrigin.BASELINE) {
                    y -= height / 2;
                }
            } else if (horizontalOrigin == HorizontalOrigin.LEFT) {
                if (verticalOrigin == VerticalOrigin.CENTER) {
                    x += width / 2;
                } else if (verticalOrigin == VerticalOrigin.TOP) {
                    x += width / 2;
                    y += height / 2;
                } else if (verticalOrigin == VerticalOrigin.BOTTOM || verticalOrigin == VerticalOrigin.BASELINE) {
                    x += width / 2;
                    y -= height / 2;
                }
            } else if (horizontalOrigin == HorizontalOrigin.RIGHT) {
                if (verticalOrigin == VerticalOrigin.CENTER) {
                    x -= width / 2;
                } else if (verticalOrigin == VerticalOrigin.TOP) {
                    x -= width / 2;
                    y += height / 2;
                } else if (verticalOrigin == VerticalOrigin.BOTTOM || verticalOrigin == VerticalOrigin.BASELINE) {
                    x -= width / 2;
                    y -= height / 2;
                }
            }
            x += pixelOffset.x;
            y += pixelOffset.y;

            let xLeft = x - width / 2;
            let yTop = y - height / 2;
            context.drawImage(img, xLeft, yTop, width, height);
        }
        if (label && fontStyle) {
            // let { fontFamily, fontSize, fontStyle: fontStyle_, fontWeight, lineHeight } = fontStyle;
            // let { text, scale, style, fillColor, outlineColor, outlineWidth, verticalOrigin, horizontalOrigin, pixelOffset } = label;
            // let font = fontStyle_ + " " + fontWeight + " " + fontSize + 'px/' + lineHeight + " " + fontFamily;
            // context.font = font;

            // let textlines = text.split("\n");
            // let textRows = textlines.length;
            // let maxHeight = textRows * lineHeight;
            // let x = canvas.width / 2, y = canvas.height / 2;
            // x += pixelOffset.x;
            // y += pixelOffset.y;

            // let { textBaseline, textAlign } = getBaseLineAndAlign(verticalOrigin, horizontalOrigin);
            // context.textBaseline = textBaseline;
            // context.textAlign = textAlign;
            // if (textRows > 1) {
            //   if (verticalOrigin == VerticalOrigin.CENTER) {
            //     y -= (maxHeight / 2 - lineHeight / 2);
            //   } else if (verticalOrigin == VerticalOrigin.TOP) {

            //   } else if (verticalOrigin == VerticalOrigin.BOTTOM || verticalOrigin == VerticalOrigin.BASELINE) {
            //     y -= (maxHeight / 2 + lineHeight / 2);
            //   }
            // }

            // for (let i = 0; i < textRows; i++) {
            //   let textLine = textlines[i];
            //   if (style == LabelStyle.FILL_AND_OUTLINE) {
            //     context.lineWidth = outlineWidth;
            //     context.strokeStyle = Color.toCssColorString(outlineColor);
            //     context.strokeText(textLine, x, y);
            //   }
            //   context.fillStyle = Color.toCssColorString(fillColor);
            //   context.fillText(textLine, x, y);
            //   y += lineHeight;
            // }

            // 优化文字清晰度
            // 优化描边尖刺
            let { verticalOrigin, horizontalOrigin, pixelOffset } = label;
            // let textCanvas = drawTextCanvas(label, fontStyle);
            let textCanvas = drawTextCanvas2(label, fontStyle);
            let x = canvas.width / 2,
                y = canvas.height / 2;
            let width = textCanvas.width / 2;
            let height = textCanvas.height / 2;

            if (horizontalOrigin == HorizontalOrigin.CENTER) {
                if (verticalOrigin == VerticalOrigin.CENTER) {
                } else if (verticalOrigin == VerticalOrigin.TOP) {
                    y += height / 2;
                } else if (verticalOrigin == VerticalOrigin.BOTTOM || verticalOrigin == VerticalOrigin.BASELINE) {
                    y -= height / 2;
                }
            } else if (horizontalOrigin == HorizontalOrigin.LEFT) {
                if (verticalOrigin == VerticalOrigin.CENTER) {
                    x += width / 2;
                } else if (verticalOrigin == VerticalOrigin.TOP) {
                    x += width / 2;
                    y += height / 2;
                } else if (verticalOrigin == VerticalOrigin.BOTTOM || verticalOrigin == VerticalOrigin.BASELINE) {
                    x += width / 2;
                    y -= height / 2;
                }
            } else if (horizontalOrigin == HorizontalOrigin.RIGHT) {
                if (verticalOrigin == VerticalOrigin.CENTER) {
                    x -= width / 2;
                } else if (verticalOrigin == VerticalOrigin.TOP) {
                    x -= width / 2;
                    y += height / 2;
                } else if (verticalOrigin == VerticalOrigin.BOTTOM || verticalOrigin == VerticalOrigin.BASELINE) {
                    x -= width / 2;
                    y -= height / 2;
                }
            }
            x += pixelOffset.x;
            y += pixelOffset.y;
            let xLeft = x - width / 2;
            let yTop = y - height / 2;
            context.drawImage(textCanvas, xLeft, yTop, width, height);
        }
        return canvas;
    }

    // label文本canvas绘制
    function drawTextCanvas2(label, fontStyle) {
        let { fontFamily, fontSize, fontStyle: fontStyle_, fontWeight, lineHeight } = fontStyle;
        let {
            text,
            scale,
            style,
            fillColor,
            outlineColor,
            outlineWidth,
            verticalOrigin,
            horizontalOrigin,
            pixelOffset,
        } = label;
        // 优化文字清晰度
        fontSize *= 2 * scale;
        lineHeight *= 2 * scale;
        let font = fontStyle_ + " " + fontWeight + " " + fontSize + "px/" + lineHeight + " " + fontFamily;

        let textlines = text.split("\n");
        let textRows = textlines.length;

        const widths = [];
        const lines = [];

        // 每一行高度固定：上边线outlineWidth + 文本size + 下边线outlineWidth
        const height = fontSize + outlineWidth;
        // 每一行行高
        const halfLineSpace = (lineHeight - fontSize) / 2;

        // 每一行单独绘制一个canvas，需要描边切除超容器范围的尖刺纹理
        for (let m = 0; m < textRows; m++) {
            const textLine = textlines[m];
            // 圆角 半角 长度
            const byteLen = getByteLen(textLine);
            const width = (byteLen * fontSize) / 2 + outlineWidth * 2;
            const lineCanvas = new OffscreenCanvas(width, height);
            const lineContext = lineCanvas.getContext("2d");

            lineContext.textBaseline = "middle";
            lineContext.textAlign = "center";
            lineContext.font = font;

            // 正中位置绘画文字
            const anchorX = width / 2;
            const anchorY = height / 2 + outlineWidth / 2;
            // 描边及纹理绘制
            if (style == LabelStyle.FILL_AND_OUTLINE) {
                lineContext.lineWidth = outlineWidth;
                lineContext.strokeStyle = Color.toCssColorString(outlineColor);
                lineContext.strokeText(textLine, anchorX, anchorY);
            }
            lineContext.fillStyle = Color.toCssColorString(fillColor);
            lineContext.fillText(textLine, anchorX, anchorY);
            lines.push(lineCanvas);
            widths.push(width);
        }

        // 多行文本容器
        const multilineCanvasWidth = Math.max.apply(null, widths);
        const multilineCanvasHeight = (lineHeight + outlineWidth) * textRows;
        const multilineCanvas = new OffscreenCanvas(multilineCanvasWidth, multilineCanvasHeight);
        const multilineCtx = multilineCanvas.getContext("2d");

        // 拼装行
        let lineY = halfLineSpace;
        const centerxi = multilineCanvasWidth / 2;
        for (let n = 0; n < lines.length; n++) {
            const lineCanvas = lines[n];
            multilineCtx.drawImage(lineCanvas, centerxi - lineCanvas.width / 2, lineY);

            // 行高 + 行距
            lineY += lineCanvas.height;
            lineY += halfLineSpace * 2;
        }

        return multilineCanvas;
    }

    function drawTextCanvas(label, fontStyle) {
        let { fontFamily, fontSize, fontStyle: fontStyle_, fontWeight, lineHeight } = fontStyle;
        let {
            text,
            scale,
            style,
            fillColor,
            outlineColor,
            outlineWidth,
            verticalOrigin,
            horizontalOrigin,
            pixelOffset,
        } = label;
        // 优化文字清晰度
        fontSize *= 2;
        lineHeight *= 2;
        let font = fontStyle_ + " " + fontWeight + " " + fontSize + "px/" + lineHeight + " " + fontFamily;

        let textlines = text.split("\n");
        let textRows = textlines.length;

        let widths = [];
        for (let j = 0; j < textRows; j++) {
            let textLine = textlines[j];
            let byteLen = getByteLen(textLine);
            let width = (byteLen * fontSize) / 2 + outlineWidth * 2 * 2;
            widths.push(width);
        }
        let maxWidth = Math.max.apply(null, widths);

        let lineSpace = lineHeight - fontSize;
        let innerCanvasWidth = maxWidth;
        let innerCanvasHeight = textRows * fontSize + (textRows - 1) * lineSpace + outlineWidth * 2;
        let innerCanvas = new OffscreenCanvas(innerCanvasWidth, innerCanvasHeight);
        let innerContext = innerCanvas.getContext("2d");
        innerContext.textBaseline = "middle";
        innerContext.textAlign = "center";
        innerContext.font = font;

        let y = innerCanvasHeight / 2;
        for (let i = 0; i < textRows; i++) {
            let textLine = textlines[i];
            if (style == LabelStyle.FILL_AND_OUTLINE) {
                innerContext.lineWidth = outlineWidth * 2;
                innerContext.strokeStyle = Color.toCssColorString(outlineColor);
                innerContext.strokeText(textLine, innerCanvasWidth / 2, y);
            }
            innerContext.fillStyle = Color.toCssColorString(fillColor);
            innerContext.fillText(textLine, innerCanvasWidth / 2, y);
            y += lineHeight;
        }
        return innerCanvas;
    }

    function createCanvas(styleOpt) {
        // 计算canvas尺寸
        let rect = computeRect(styleOpt);

        let width = rect.width;
        let height = rect.height;
        let canvas = new OffscreenCanvas(width, height);
        return canvas;
    }

    function computeRect(styleOpt) {
        let label = styleOpt.label;
        let billboard = styleOpt.billboard;
        let fontStyle = label ? label.fontStyle : undefined;
        let maxWidths = [],
            maxHeights = [];
        if (billboard) {
            let { scale, width, height, img, verticalOrigin, horizontalOrigin, pixelOffset } = billboard;
            width *= scale;
            height *= scale;
            let x = 0,
                y = 0;
            if (horizontalOrigin == HorizontalOrigin.CENTER) {
                if (verticalOrigin == VerticalOrigin.CENTER) {
                } else if (verticalOrigin == VerticalOrigin.TOP) {
                    y += height / 2;
                } else if (verticalOrigin == VerticalOrigin.BOTTOM || verticalOrigin == VerticalOrigin.BASELINE) {
                    y -= height / 2;
                }
            } else if (horizontalOrigin == HorizontalOrigin.LEFT) {
                if (verticalOrigin == VerticalOrigin.CENTER) {
                    x += width / 2;
                } else if (verticalOrigin == VerticalOrigin.TOP) {
                    x += width / 2;
                    y += height / 2;
                } else if (verticalOrigin == VerticalOrigin.BOTTOM || verticalOrigin == VerticalOrigin.BASELINE) {
                    x += width / 2;
                    y -= height / 2;
                }
            } else if (horizontalOrigin == HorizontalOrigin.RIGHT) {
                if (verticalOrigin == VerticalOrigin.CENTER) {
                    x -= width / 2;
                } else if (verticalOrigin == VerticalOrigin.TOP) {
                    x -= width / 2;
                    y += height / 2;
                } else if (verticalOrigin == VerticalOrigin.BOTTOM || verticalOrigin == VerticalOrigin.BASELINE) {
                    x -= width / 2;
                    y -= height / 2;
                }
            }
            x += pixelOffset.x;
            y += pixelOffset.y;

            let xLeft = x - width / 2;
            let yTop = y - height / 2;
            let xRight = xLeft + width;
            let yBottom = yTop + height;

            let halfWidth = Math.max(Math.abs(xLeft), Math.abs(xRight));
            let halfHeight = Math.max(Math.abs(yTop), Math.abs(yBottom));
            maxWidths.push(halfWidth * 2);
            maxHeights.push(halfHeight * 2);
        }
        if (label && fontStyle) {
            let { fontFamily, fontSize, fontWeight, lineHeight } = fontStyle;
            let {
                text,
                scale,
                style,
                fillColor,
                outlineColor,
                outlineWidth,
                verticalOrigin,
                horizontalOrigin,
                pixelOffset,
            } = label;

            let textlines = text.split("\n");
            let textRows = textlines.length;
            let maxHeight = textRows * lineHeight;
            let x = 0,
                y = 0;
            x += pixelOffset.x;
            y += pixelOffset.y;

            let widths = [];
            for (let i = 0; i < textRows; i++) {
                let textLine = textlines[i];
                let byteLen = getByteLen(textLine);
                let width = (byteLen * fontSize) / 2 + outlineWidth * 2;
                widths.push(width);
            }
            let fontWidth = Math.max.apply(null, widths);
            let fontHeight = maxHeight + outlineWidth * 2;
            let xLeft = x - fontWidth;
            let yTop = y - fontHeight;
            let xRight = x + fontWidth;
            let yBottom = y + fontHeight;

            let halfWidth = Math.max(Math.abs(xLeft), Math.abs(xRight));
            let halfHeight = Math.max(Math.abs(yTop), Math.abs(yBottom));
            maxWidths.push(halfWidth * 2);
            maxHeights.push(halfHeight * 2);
        }
        let maxWidth = Math.max.apply(null, maxWidths);
        let maxHeight = Math.max.apply(null, maxHeights);
        maxWidth = Math.ceil(maxWidth);
        maxHeight = Math.ceil(maxHeight);
        if (maxWidth % 2 !== 0) {
            maxWidth += 1;
        }
        if (maxHeight % 2 !== 0) {
            maxHeight += 1;
        }
        return {
            width: maxWidth,
            height: maxHeight,
        };
    }

    function getByteLen(val) {
        var len = 0;
        for (var i = 0; i < val.length; i++) {
            var a = val.charAt(i);
            if (a.match(/[^\x00-\xff]/gi) != null) {
                len += 2;
            } else {
                len += 1;
            }
        }
        return len;
    }

    function getBaseLineAndAlign(verticalOrigin, horizontalOrigin) {
        let textBaseline = "middle";
        let textAlign = "center";

        if (verticalOrigin == VerticalOrigin.CENTER) {
            textBaseline = "middle";
        } else if (verticalOrigin == VerticalOrigin.BOTTOM) {
            textBaseline = "bottom";
        } else if (verticalOrigin == VerticalOrigin.BASELINE) {
            textBaseline = "alphabetic";
        } else if (verticalOrigin == VerticalOrigin.TOP) {
            textBaseline = "top";
        } else {
        }
        if (horizontalOrigin == HorizontalOrigin.CENTER) {
            textAlign = "center";
        } else if (horizontalOrigin == HorizontalOrigin.LEFT) {
            textAlign = "left";
        } else if (horizontalOrigin == HorizontalOrigin.RIGHT) {
            textAlign = "right";
        } else {
        }
        return {
            textBaseline,
            textAlign,
        };
    }

    function getImage(requestParameters) {
        return new Promise(function (resolve, reject) {
            if (!requestParameters.headers) {
                requestParameters.headers = {};
            }
            requestParameters.headers.accept = "image/webp,*/*";
            requestParameters.type = "arrayBuffer";

            var controller = new AbortController();
            var request = new Request(requestParameters.url, {
                method: requestParameters.method || "GET",
                body: requestParameters.body,
                credentials: requestParameters.credentials,
                headers: requestParameters.headers,
                // referrer: getReferrer(),
                signal: controller.signal,
            });
            fetch(request).then((response) => {
                if (response.ok) {
                    if (requestParameters.type === "arrayBuffer") {
                        response.arrayBuffer().then((result) => {
                            var blob = new Blob([new Uint8Array(result)], {
                                type: "image/png",
                            });
                            createImageBitmap(blob).then((imgBitmap) => {
                                resolve(imgBitmap);
                            });
                        });
                    }
                }
            });
        });
    }

    class RGBAImage {
        constructor(size, data) {
            createImage(this, size, 4, data);
        }

        resize(size) {
            // resizeImage(this, size, 4);
        }

        clone() {
            return new RGBAImage(
                {
                    width: this.width,
                    height: this.height,
                },
                new Uint8Array(this.data)
            );
        }

        static copy(srcImg, dstImg, srcPt, dstPt, size) {
            copyImage(srcImg, dstImg, srcPt, dstPt, size, 4);
        }
    }

    function copyImage(srcImg, dstImg, srcPt, dstPt, size, channels) {
        if (size.width === 0 || size.height === 0) {
            return dstImg;
        }

        if (
            size.width > srcImg.width ||
            size.height > srcImg.height ||
            srcPt.x > srcImg.width - size.width ||
            srcPt.y > srcImg.height - size.height
        ) {
            throw new RangeError("out of range source coordinates for image copy");
        }

        if (
            size.width > dstImg.width ||
            size.height > dstImg.height ||
            dstPt.x > dstImg.width - size.width ||
            dstPt.y > dstImg.height - size.height
        ) {
            throw new RangeError("out of range destination coordinates for image copy");
        }

        const srcData = srcImg.data;
        const dstData = dstImg.data;

        // assert(srcData !== dstData);

        for (let y = 0; y < size.height; y++) {
            const srcOffset = ((srcPt.y + y) * srcImg.width + srcPt.x) * channels;
            const dstOffset = ((dstPt.y + y) * dstImg.width + dstPt.x) * channels;
            for (let i = 0; i < size.width * channels; i++) {
                dstData[dstOffset + i] = srcData[srcOffset + i];
            }
        }

        return dstImg;
    }

    function createImage(image, { width, height }, channels, data) {
        if (!data) {
            data = new Uint8ClampedArray(width * height * channels);
        } else if (data.length !== width * height * channels) {
            throw new RangeError("mismatched image size");
        }
        image.width = width;
        image.height = height;
        image.data = data;
        return image;
    }

    function getImageData(imageBitmap) {
        let width = imageBitmap.width;
        let height = imageBitmap.height;
        const canvas = new OffscreenCanvas(width, height);
        const context = canvas.getContext("2d");
        if (!context) {
            throw new Error("failed to create canvas 2d context");
        }
        context.drawImage(imageBitmap, 0, 0, width, height);
        return context.getImageData(0, 0, width, height);
    }

    function getIcoImg(id) {
        var sprData = self._sprite[id].data;
        var { data, width, height, c } = sprData;
        if (!data) return undefined;
        if (c) return c;
        c = new OffscreenCanvas(width, height);
        var ctx = c.getContext("2d");
        var imgd = new ImageData(data, width, height);
        ctx.putImageData(imgd, 0, 0);
        sprData.c = c;
        return c;
    }

    return createTaskProcessorWorker(createWTFSLabel);
});
