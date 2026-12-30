import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';

import { Url, UrlDocument } from '../schemas/url.schema';

@Injectable()
export class UrlRepository {
  constructor(
    @InjectModel(Url.name)
    private readonly urlModel: Model<UrlDocument>,
  ) {}

  async create(urlData: Partial<Url>): Promise<UrlDocument> {
    return this.urlModel.create(urlData);
  }

  async findByShortCode(shortCode: string): Promise<UrlDocument | null> {
    return this.urlModel.findOne({ shortCode }).exec();
  }

  async findAllByUserId(
    userId: string,
    skip: number,
    limit: number,
  ): Promise<UrlDocument[]> {
    return this.urlModel
      .find({ userId: new Types.ObjectId(userId) })
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .exec();
  }

  async countByUserId(userId: string): Promise<number> {
    return this.urlModel
      .countDocuments({
        userId: new Types.ObjectId(userId),
      })
      .exec();
  }

  async findByIdAndUserId(
    id: string,
    userId: string,
  ): Promise<UrlDocument | null> {
    return this.urlModel
      .findOne({
        _id: id,
        userId: new Types.ObjectId(userId),
      })
      .exec();
  }

  async updateById(
    id: string,
    userId: string,
    originalUrl: string,
  ): Promise<UrlDocument | null> {
    return this.urlModel
      .findOneAndUpdate(
        {
          _id: id,
          userId: new Types.ObjectId(userId),
        },
        { originalUrl },
        { new: true, runValidators: true },
      )
      .exec();
  }

  async deleteById(id: string, userId: string) {
    return this.urlModel
      .findOneAndDelete({
        _id: id,
        userId: new Types.ObjectId(userId),
      })
      .exec();
  }

  async incrementClickCount(shortCode: string) {
    return this.urlModel
      .findOneAndUpdate({ shortCode }, { $inc: { clickCount: 1 } })
      .exec();
  }
}
