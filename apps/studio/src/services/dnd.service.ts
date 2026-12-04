import type { RefObject } from 'react';

export class DragandDropService {
  constructor(private elementRef: RefObject<any>) {}

  handleDragOver = (
    event: React.DragEvent<any>,
    cb?: (event: React.DragEvent<any>) => void,
  ) => {
    event.preventDefault();
    event.dataTransfer.dropEffect = 'move';
    if (this.elementRef?.current) {
      this.elementRef.current.classList.add(
        'border-dashed',
        'border-2',
        'border-blue-400'
      );
    }

    if (cb) {
      cb(event);
    }
  };

  handleDragLeave = (
    event: React.DragEvent<any>,
    cb?: (event: React.DragEvent<any>) => void,
  ) => {
    if (this.elementRef?.current) {
      this.elementRef.current.classList.remove(
        'border-dashed',
        'border-2',
        'border-blue-400'
      );
    }

    if (cb) {
      cb(event);
    }
  };

  handleDrop = async (
    event: React.DragEvent<any>,
    cb?: (event: React.DragEvent<any>, data: any) => Promise<void>
  ) => {
    event.preventDefault();
    if (this.elementRef.current) {
      this.elementRef.current.classList.remove(
        'border-dashed',
        'border-2',
        'border-blue-400'
      );
    }

    const data = event.dataTransfer.getData('text/plain');

    if (cb) {
      await cb(event, data);
    }
  };
}
