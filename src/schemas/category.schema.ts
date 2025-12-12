import { Prop, Schema, SchemaFactory } from "@nestjs/mongoose";
import { Document, Types } from "mongoose";

export type CategoryDocument = Category & Document;

@Schema({
    timestamps: true,
})

export class Category {
    @Prop ({ required: true, trim: true})
    name: string;

    @Prop({
        type: Types.ObjectId,
        ref: 'Category',
        default: null
    })
    parent: Types.ObjectId | null;

    @Prop({ enum: ['active', 'inactive'], default: 'active'})
    status: string;

    @Prop({ type: String, ref: 'User', required: true})
    createdBy: string;

    @Prop({type: Date, default: Date.now})
    createdAt: Date;

    @Prop({type: Date, default: Date.now})
    updatedAt: Date;
}

export const CategorySchema = SchemaFactory.createForClass(Category);

CategorySchema.index({ parent: 1, status: 1 });
CategorySchema.index({ createdBy: 1 });
CategorySchema.index({ name: 1, parent: 1, createdBy: 1 }, { unique: true  });
