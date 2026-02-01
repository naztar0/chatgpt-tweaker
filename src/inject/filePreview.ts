/**
 * Copyright (c) 2026 Nazar Taran
 * All rights reserved.
 *
 * This source code is provided for reference and review only.
 * Copying, modifying, or distributing this code without permission is prohibited.
 */

import '@/styles/filePreview.css';

export class FilePreview {
  private readonly container: HTMLDivElement;
  private readonly img: HTMLImageElement;
  private visible = false;
  private isDragging = false;
  private isResizing = false;
  private currentHandle: string | null = null;
  private startX = 0;
  private startY = 0;
  private startWidth = 0;
  private startHeight = 0;
  private startLeft = 0;
  private startTop = 0;
  private aspectRatio = 1;

  private width = 400;

  constructor(left: number, top: number) {
    this.container = document.createElement('div');
    this.container.className = 'tweaker-file-preview';
    this.container.style.left = `${left}px`;
    this.container.style.top = `${top}px`;

    const closeChar = document.createElement('span');
    closeChar.innerHTML = '×';

    const closeBtn = document.createElement('button');
    closeBtn.className = 'file-preview-close';
    closeBtn.onclick = () => this.close();
    closeBtn.appendChild(closeChar);

    this.img = document.createElement('img');
    this.img.className = 'file-preview-img';

    const resizeHandles = ['nw', 'ne', 'sw', 'se'];
    resizeHandles.forEach(pos => {
      const handle = document.createElement('div');
      handle.className = `resize-handle resize-${pos}`;
      handle.dataset.position = pos;
      this.container.appendChild(handle);
    });

    this.container.appendChild(closeBtn);
    this.container.appendChild(this.img);

    this.attachEventListeners();
  }

  private attachEventListeners() {
    this.container.addEventListener('mousedown', this.onMouseDown.bind(this));
    document.addEventListener('mousemove', this.onMouseMove.bind(this));
    document.addEventListener('mouseup', this.onMouseUp.bind(this));
  }

  private onMouseDown(e: MouseEvent) {
    const target = e.target as HTMLElement;

    if (target.classList.contains('resize-handle')) {
      this.isResizing = true;
      this.currentHandle = target.dataset.position || null;
      this.startX = e.clientX;
      this.startY = e.clientY;
      this.startWidth = this.container.offsetWidth;
      this.startHeight = this.container.offsetHeight;
      this.startLeft = this.container.offsetLeft;
      this.startTop = this.container.offsetTop;
      e.preventDefault();
    } else if (!target.classList.contains('file-preview-close')) {
      this.isDragging = true;
      this.startX = e.clientX - this.container.offsetLeft;
      this.startY = e.clientY - this.container.offsetTop;
      e.preventDefault();
    }
  }

  private onMouseMove(e: MouseEvent) {
    if (this.isDragging) {
      this.container.style.left = `${e.clientX - this.startX}px`;
      this.container.style.top = `${e.clientY - this.startY}px`;
    } else if (this.isResizing && this.currentHandle) {
      const dx = e.clientX - this.startX;
      const dy = e.clientY - this.startY;

      let newWidth = this.startWidth;
      let newLeft = this.startLeft;
      let newTop = this.startTop;

      // Calculate new width based on handle direction
      if (this.currentHandle.includes('e')) {
        newWidth = this.startWidth + dx;
      }
      if (this.currentHandle.includes('w')) {
        newWidth = this.startWidth - dx;
      }
      if (this.currentHandle.includes('s')) {
        newWidth = this.startWidth + dy / this.aspectRatio;
      }
      if (this.currentHandle.includes('n')) {
        newWidth = this.startWidth - dy / this.aspectRatio;
      }

      // Enforce minimum width
      if (newWidth < 100) newWidth = 100;

      // Calculate height from width maintaining aspect ratio
      const newHeight = newWidth * this.aspectRatio;

      // Adjust position for west handles
      if (this.currentHandle.includes('w')) {
        newLeft = this.startLeft + (this.startWidth - newWidth);
      }

      // Adjust position for north handles
      if (this.currentHandle.includes('n')) {
        newTop = this.startTop + (this.startHeight - newHeight);
      }

      this.width = newWidth;
      this.container.style.width = `${newWidth}px`;
      this.container.style.height = `${newHeight}px`;
      this.container.style.left = `${newLeft}px`;
      this.container.style.top = `${newTop}px`;
    }
  }

  private onMouseUp() {
    this.isDragging = false;
    this.isResizing = false;
    this.currentHandle = null;
  }

  public updateImage(src: string) {
    const tempImg = new Image();
    tempImg.onload = () => {
      this.aspectRatio = tempImg.height / tempImg.width;
      const height = this.width * this.aspectRatio;

      this.container.style.width = `${this.width}px`;
      this.container.style.height = `${height}px`;
      this.img.src = src;
    };
    tempImg.src = src;
  }

  public show() {
    if (!this.visible) {
      document.body.appendChild(this.container);
      this.visible = true;
    }
  }

  public close() {
    this.container.remove();
    this.visible = false;
  }
}
