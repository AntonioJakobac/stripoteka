import { HttpStatus, Injectable, NotFoundException } from '@nestjs/common';
import type { CoverForm } from '@stripoteka/schemas';
import type { Response } from 'express';
import { randomUUID } from 'node:crypto';
import { apiError } from '../common/api-error.js';
import { CoverFiles } from './cover-files.js';
import { coverImages } from './cover-image.js';
import { coverFile } from './cover-sizes.js';
import { AdminCoverDto } from './covers.dto.js';
import { CoversRepository } from './covers.repository.js';

const FILE = /^([0-9a-f-]{36})-(?:160|480|1200)\.webp$/;

@Injectable()
export class CoversService {
  constructor(
    private readonly repository: CoversRepository,
    private readonly files: CoverFiles,
  ) {}

  async save(
    id: number,
    form: CoverForm,
    image: Buffer | undefined,
  ): Promise<AdminCoverDto> {
    const { source, allowed } = form;
    const current = await this.findCurrent(id);
    if (image) {
      return { name: await this.replace(id, form, image), source, allowed };
    }
    const { name } = form;
    if (!name) {
      throw apiError(HttpStatus.BAD_REQUEST, [
        { field: 'image', code: 'IMAGE_REQUIRED' },
      ]);
    }
    const isSaved =
      current.coverName === name &&
      (await this.repository.describe(id, name, {
        coverSource: source,
        coverAllowed: allowed,
      }));
    if (!isSaved) {
      // Otherwise the permission would go to an image that the editor has not seen.
      throw apiError(HttpStatus.CONFLICT, [{ code: 'COVER_CHANGED' }]);
    }
    return { name, source, allowed };
  }

  async remove(id: number) {
    const before = await this.repository.replace(id, {
      coverName: null,
      coverSource: null,
      coverAllowed: false,
      coverWidth: null,
      coverHeight: null,
    });
    if (!before) {
      throw new NotFoundException();
    }
    await this.files.remove(before.coverName);
  }

  async sendToVisitor(file: string, response: Response) {
    const name = FILE.exec(file)?.[1];
    if (!name || !(await this.repository.isAllowed(name))) {
      throw new NotFoundException();
    }
    // The browser asks every time, because the permission can be taken back.
    await this.files.send(response, file, 'no-cache');
  }

  async sendToEditor(id: number, response: Response) {
    const { coverName } = await this.findCurrent(id);
    if (coverName === null) {
      throw new NotFoundException();
    }
    await this.files.send(response, coverFile(coverName, 'medium'), 'no-store');
  }

  private async findCurrent(id: number) {
    const edition = await this.repository.findByEdition(id);
    if (!edition) {
      throw new NotFoundException();
    }
    return edition;
  }

  /** The image is made before the transaction, so other editors do not wait for it. */
  private async replace(
    id: number,
    { source, allowed }: CoverForm,
    image: Buffer,
  ) {
    const { files, width, height } = await coverImages(image);
    const name = randomUUID();
    try {
      await this.files.save(name, files);
      const before = await this.repository.replace(id, {
        coverName: name,
        coverSource: source,
        coverAllowed: allowed,
        coverWidth: width,
        coverHeight: height,
      });
      if (!before) {
        throw new NotFoundException();
      }
      await this.files.remove(before.coverName);
    } catch (error) {
      if (await this.isUnused(id, name)) {
        await this.files.remove(name);
      }
      throw error;
    }
    return name;
  }

  /** A lost connection can hide that the database has saved the new cover after all. */
  private async isUnused(id: number, name: string) {
    try {
      const edition = await this.repository.findByEdition(id);
      return edition?.coverName !== name;
    } catch {
      // An extra file is harmless, a cover without its files is not.
      return false;
    }
  }
}
