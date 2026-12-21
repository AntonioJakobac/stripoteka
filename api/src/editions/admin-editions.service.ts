import { Injectable, NotFoundException } from '@nestjs/common';
import { EditionForm, NewEditionForm } from '@stripoteka/schemas';
import {
  choiceGone,
  editionExists,
  nameTaken,
  stillHas,
  workChanged,
} from '../common/catalog-errors.js';
import { sortByName } from '../common/sorting.js';
import { adminCover } from '../covers/cover-fields.js';
import { CoverFiles } from '../covers/cover-files.js';
import { orRefuse } from '../prisma/refusals.js';
import {
  AdminEditionDto,
  AdminEditionPageDto,
  AdminWorkDto,
} from './admin-editions.dto.js';
import { AdminEditionsRepository } from './admin-editions.repository.js';
import { editionSlug } from './edition-slug.js';
import { EditionData, EditionWriter } from './edition-writer.js';

const PAGE_SIZE = 50;
const MAX_SUGGESTIONS = 20;

@Injectable()
export class AdminEditionsService {
  constructor(
    private readonly repository: AdminEditionsRepository,
    private readonly covers: CoverFiles,
  ) {}

  async findPage(
    search: string,
    wantedPage: number,
  ): Promise<AdminEditionPageDto> {
    const total = await this.repository.count(search);
    const lastPage = Math.max(1, Math.ceil(total / PAGE_SIZE));
    const page = wantedPage <= lastPage ? wantedPage : 1;
    const skip = (page - 1) * PAGE_SIZE;
    const items = await this.repository.findNewest(search, skip, PAGE_SIZE);
    return { items, total, page, lastPage };
  }

  async findWorks(search: string): Promise<AdminWorkDto[]> {
    const works = await this.repository.findWorks(search, MAX_SUGGESTIONS);
    return works.map(({ editions, ...work }) => ({
      ...work,
      editions: editions.map(({ series, ...edition }) => ({
        ...edition,
        seriesName: series.name,
      })),
    }));
  }

  async findOne(id: number): Promise<AdminEditionDto> {
    const edition = await this.repository.findById(id);
    if (!edition) {
      throw new NotFoundException();
    }
    const { work, authors, coverName, coverSource, coverAllowed, ...rest } =
      edition;
    const { _count, ...workFields } = work;
    return {
      ...rest,
      authors: sortByName(
        authors.map(({ author, role }) => ({ name: author.name, role })),
      ),
      cover: adminCover({ coverName, coverSource, coverAllowed }),
      work: { ...workFields, editionCount: _count.editions },
    };
  }

  async create(form: NewEditionForm): Promise<AdminEditionDto> {
    const { id } = await this.repository.write(async (writer) => {
      const series = await this.chooseSeries(writer, form.series);
      const workId = await this.chooseWork(writer, form);
      const data = editionData(form, series.id, workId);
      await this.assertNew(writer, data, null);
      const slug = editionSlug(series.name, form);
      return writer.addEdition(data, slug, form.authors);
    });
    return this.findOne(id);
  }

  async update(id: number, form: EditionForm): Promise<AdminEditionDto> {
    await this.repository.write(async (writer) => {
      const edition = await writer.findEdition(id);
      if (!edition) {
        throw new NotFoundException();
      }
      const series = await this.chooseSeries(writer, form.series);
      const workId = await this.chooseWork(writer, form, edition.workId);
      const data = editionData(form, series.id, workId);
      await this.assertNew(writer, data, id);
      await writer.updateEdition(id, data, form.authors);
      await this.dropEmptyWork(writer, edition.workId);
    });
    return this.findOne(id);
  }

  async delete(id: number) {
    const coverName = await this.repository.write(async (writer) => {
      const edition = await orRefuse(writer.deleteEdition(id), {
        linked: stillHas('ON_SHELF'),
        missing: new NotFoundException(),
      });
      await this.dropEmptyWork(writer, edition.workId);
      return edition.coverName;
    });
    // Only now is it certain that the edition is gone.
    await this.covers.remove(coverName);
  }

  private async chooseSeries(
    writer: EditionWriter,
    choice: EditionForm['series'],
  ) {
    if (choice.kind === 'existing') {
      const series = await writer.findSeries(choice.id);
      if (!series) {
        throw choiceGone('series.id');
      }
      return series;
    }
    const { name, publisher } = choice;
    const { id: publisherId } =
      publisher.kind === 'existing'
        ? publisher
        : await orRefuse(writer.addPublisher(publisher.name), {
            duplicate: nameTaken('series.publisher.name'),
          });
    return orRefuse(writer.addSeries({ name, publisherId }), {
      duplicate: nameTaken('series.name'),
      linked: choiceGone('series.publisher.id'),
    });
  }

  /** `currentId` is the work of an edition that is being changed. */
  private async chooseWork(
    writer: EditionWriter,
    { title, work }: Pick<EditionForm, 'title' | 'work'>,
    currentId?: number,
  ) {
    if (work.kind === 'existing') {
      if (!(await writer.findWork(work.id))) {
        throw choiceGone('work.id');
      }
      return work.id;
    }
    const { year, description } = work;
    const data = { title: work.title ?? title, year, description };
    if (work.kind === 'current') {
      if (work.id !== currentId) {
        throw workChanged();
      }
      await writer.updateWork(work.id, data);
      return work.id;
    }
    return (await writer.addWork(data)).id;
  }

  private async assertNew(
    writer: EditionWriter,
    data: EditionData,
    id: number | null,
  ) {
    const same = await writer.findSame(data, id);
    if (same) {
      throw editionExists(same.slug);
    }
  }

  private async dropEmptyWork(writer: EditionWriter, id: number) {
    await orRefuse(writer.deleteWorkWithoutEditions(id), {
      linked: stillHas('WORK_RATED'),
    });
  }
}

const editionData = (
  { title, number, year, pageCount }: NewEditionForm | EditionForm,
  seriesId: number,
  workId: number,
): EditionData => ({ title, number, year, pageCount, seriesId, workId });
