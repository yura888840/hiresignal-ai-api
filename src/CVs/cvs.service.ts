import { Injectable, Logger } from '@nestjs/common';
import { CV } from './cv.entity';
import { CVsRepository } from './cvs.repository';
import { CVApprovalStatus } from './enum/cv-approval-status.enum';
import { EntityNotFoundException } from '../exceptions/types/entity-not-found.exception';
import { CandidateIsNotValidForCVException } from './exception/types/candidate-is-not-valid-for-cv.exception';

@Injectable()
export class CVsService {
  private readonly logger: Logger = new Logger(CVsService.name);

  constructor(private readonly repository: CVsRepository) {}

  async create(cv: CV): Promise<CV> {
    cv.approvalStatus = CVApprovalStatus.IN_REVIEW;

    if (!this.isValidaCandidate(cv.candidate_id)) {
      throw new CandidateIsNotValidForCVException(cv.candidate_id, cv.id);
    }

    const saved: CV = await this.repository.createAndLink(cv);
    this.logger.log(`CV created: id ${saved.id}`);

    return saved;
  }

  private isValidaCandidate(candidate_id: number): boolean {
    // TODO: Implement your candidate validation logic here
    return true;
  }

  async getAllApproved(): Promise<CV[]> {
    return this.repository.findAllActive();
  }

  async getById(id: number): Promise<CV> {
    const cv = await this.repository.findById(id);
    if (!cv) {
      throw new EntityNotFoundException(CV.name, id);
    }
    return cv;
  }

  async getByUserId(userId: number): Promise<CV | null> {
    return this.repository.findByUserId(userId);
  }

  async update(id: number, changes: Partial<CV>): Promise<void> {
    const cv = await this.getById(id);
    Object.assign(cv, changes, { id });
    await this.repository.save(cv);
    this.logger.log(`CV updated: id ${id}`);
  }

  async approveById(id: number): Promise<void> {
    const cv = await this.getById(id);
    cv.approvalStatus = CVApprovalStatus.APPROVED;
    await this.repository.save(cv);
    this.logger.log(`CV marked as approved: id ${id}`);
  }

  async deleteById(id: number): Promise<void> {
    await this.getById(id);
    await this.repository.deleteById(id);
    this.logger.log(`CV deleted: id ${id}`);
  }
}
