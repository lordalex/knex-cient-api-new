import { GraphQLScalarType, Kind } from 'graphql';

export type FilterResult = {
    error?: string;
    data?: any;
};

interface Filters {
    [key: string]: (value: any, config?: any) => FilterResult;
}

export const filters: Filters = {
    String: (value: any): FilterResult => {
        if (typeof value !== 'string') {
            return { error: "Not a valid String" };
        }
        if (value.length < 2) {
            return { error: "String too Short" };
        }
        return { data: value };
    },

    Int: (value: any): FilterResult => {
        if (typeof value !== 'number' || !Number.isInteger(value)) {
            return { error: "Not a valid Integer" };
        }
        return { data: value };
    },

    Float: (value: any): FilterResult => {
        if (typeof value !== 'number') {
            return { error: "Not a valid Float" };
        }
        return { data: value };
    },

    Boolean: (value: any): FilterResult => {
        if (typeof value !== 'boolean') {
            return { error: "Not a valid Boolean" };
        }
        return { data: value };
    },

    ID: (value: any): FilterResult => {
        if (typeof value !== 'string' && typeof value !== 'number') {
            return { error: "Not a valid ID" };
        }
        return { data: value.toString() };
    },

    Email: (value: any): FilterResult => {
        if (typeof value !== 'string') {
            return { error: "Not a valid String for Email" };
        }
        const regex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        if (regex.test(value)) {
            return { data: value };
        }
        return { error: "Not a valid Email Address" };
    },

    Date: (value: any): FilterResult => {
        if (!(value instanceof Date) && typeof value !== 'string') {
            return { error: "Not a valid Date" };
        }
        const date = value instanceof Date ? value : new Date(value);
        if (isNaN(date.getTime())) {
            return { error: "Invalid Date format" };
        }
        return { data: date };
    },

    PhoneNumber: (value: any): FilterResult => {
        if (typeof value !== 'string') {
            return { error: "Not a valid String for Phone Number" };
        }
        const regex = /^\+(?:[0-9][ -]?){6,14}[0-9]$/;
        if (regex.test(value)) {
            return { data: value };
        }
        return { error: "Not a valid Phone Number" };
    }
};

// Custom GraphQL scalar types
export const EmailScalar = new GraphQLScalarType({
    name: 'Email',
    description: 'Email custom scalar type',
    serialize(value) {
        return filters.Email(value).data;
    },
    parseValue(value) {
        return filters.Email(value).data;
    },
    parseLiteral(ast) {
        if (ast.kind === Kind.STRING) {
            return filters.Email(ast.value).data;
        }
        return null;
    },
});

export const DateScalar = new GraphQLScalarType({
    name: 'Date',
    description: 'Date custom scalar type',
    serialize(value) {
        return filters.Date(value).data;
    },
    parseValue(value) {
        return filters.Date(value).data;
    },
    parseLiteral(ast) {
        if (ast.kind === Kind.STRING || ast.kind === Kind.INT) {
            return filters.Date(ast.value).data;
        }
        return null;
    },
});

export const PhoneNumberScalar = new GraphQLScalarType({
    name: 'PhoneNumber',
    description: 'Phone Number custom scalar type',
    serialize(value) {
        return filters.PhoneNumber(value).data;
    },
    parseValue(value) {
        return filters.PhoneNumber(value).data;
    },
    parseLiteral(ast) {
        if (ast.kind === Kind.STRING) {
            return filters.PhoneNumber(ast.value).data;
        }
        return null;
    },
});

// Mapping between GraphQL types and filter functions
export const graphqlTypeToFilter: { [key: string]: keyof typeof filters } = {
    'String': 'String',
    'Int': 'Int',
    'Float': 'Float',
    'Boolean': 'Boolean',
    'ID': 'ID',
    'Email': 'Email',
    'Date': 'Date',
    'PhoneNumber': 'PhoneNumber'
};
