import { Injectable, Logger, NotFoundException } from '@nestjs/common';
import type { Response } from 'express';
import { mkdir, rm, writeFile } from 'node:fs/promises';
import { join, resolve } from 'node:path';
import { readSettings } from '../settings.js';
import { COVER_SIZES, coverFile, type CoverImages } from './cover-sizes.js';

/** The only place that knows covers are on this disk, because they will move to S3. */
@Injectable()
export class CoverFiles {
  private readonly logger = new Logger(CoverFiles.name);
  private readonly folder = resolve(readSettings().coversDir);

  async save(name: string, files: CoverImages['files']) {
    await mkdir(this.folder, { recursive: true });
    // Waits for all three, so that after a failure nothing is still being written.
    const writes = await Promise.allSettled(
      COVER_SIZES.map((size) =>
        writeFile(join(this.folder, coverFile(name, size)), files[size]),
      ),
    );
    const failed = writes.find(({ status }) => status === 'rejected');
    if (failed) {
      throw (failed as PromiseRejectedResult).reason;
    }
  }

  /** Never fails: nobody can open these files any more, so they are only a waste of space. */
  async remove(name: string | null) {
    if (name === null) {
      return;
    }
    const removals = await Promise.allSettled(
      COVER_SIZES.map((size) =>
        rm(join(this.folder, coverFile(name, size)), { force: true }),
      ),
    );
    for (const removal of removals) {
      if (removal.status === 'rejected') {
        this.logger.error(`Cover ${name} is still on the disk`, removal.reason);
      }
    }
  }

  send(response: Response, file: string, cacheControl: string) {
    return new Promise<void>((done, fail) => {
      response.sendFile(
        file,
        {
          root: this.folder,
          cacheControl: false,
          headers: { 'Cache-Control': cacheControl },
        },
        (error?: NodeJS.ErrnoException) => {
          // After the headers the only trouble is a visitor who left.
          if (!error || response.headersSent) {
            done();
          } else {
            fail(error.code === 'ENOENT' ? new NotFoundException() : error);
          }
        },
      );
    });
  }
}
