"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.graphqlTypeToFilter = exports.PhoneNumberScalar = exports.DateScalar = exports.EmailScalar = exports.filters = void 0;
const graphql_1 = require("graphql");
exports.filters = {
    String: (value) => {
        if (typeof value !== 'string') {
            return { error: "Not a valid String" };
        }
        if (value.length < 2) {
            return { error: "String too Short" };
        }
        return { data: value };
    },
    Int: (value) => {
        if (typeof value !== 'number' || !Number.isInteger(value)) {
            return { error: "Not a valid Integer" };
        }
        return { data: value };
    },
    Float: (value) => {
        if (typeof value !== 'number') {
            return { error: "Not a valid Float" };
        }
        return { data: value };
    },
    Boolean: (value) => {
        if (typeof value !== 'boolean') {
            return { error: "Not a valid Boolean" };
        }
        return { data: value };
    },
    ID: (value) => {
        if (typeof value !== 'string' && typeof value !== 'number') {
            return { error: "Not a valid ID" };
        }
        return { data: value.toString() };
    },
    Email: (value) => {
        if (typeof value !== 'string') {
            return { error: "Not a valid String for Email" };
        }
        const regex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        if (regex.test(value)) {
            return { data: value };
        }
        return { error: "Not a valid Email Address" };
    },
    Date: (value) => {
        if (!(value instanceof Date) && typeof value !== 'string') {
            return { error: "Not a valid Date" };
        }
        const date = value instanceof Date ? value : new Date(value);
        if (isNaN(date.getTime())) {
            return { error: "Invalid Date format" };
        }
        return { data: date };
    },
    PhoneNumber: (value) => {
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
exports.EmailScalar = new graphql_1.GraphQLScalarType({
    name: 'Email',
    description: 'Email custom scalar type',
    serialize(value) {
        return exports.filters.Email(value).data;
    },
    parseValue(value) {
        return exports.filters.Email(value).data;
    },
    parseLiteral(ast) {
        if (ast.kind === graphql_1.Kind.STRING) {
            return exports.filters.Email(ast.value).data;
        }
        return null;
    },
});
exports.DateScalar = new graphql_1.GraphQLScalarType({
    name: 'Date',
    description: 'Date custom scalar type',
    serialize(value) {
        return exports.filters.Date(value).data;
    },
    parseValue(value) {
        return exports.filters.Date(value).data;
    },
    parseLiteral(ast) {
        if (ast.kind === graphql_1.Kind.STRING || ast.kind === graphql_1.Kind.INT) {
            return exports.filters.Date(ast.value).data;
        }
        return null;
    },
});
exports.PhoneNumberScalar = new graphql_1.GraphQLScalarType({
    name: 'PhoneNumber',
    description: 'Phone Number custom scalar type',
    serialize(value) {
        return exports.filters.PhoneNumber(value).data;
    },
    parseValue(value) {
        return exports.filters.PhoneNumber(value).data;
    },
    parseLiteral(ast) {
        if (ast.kind === graphql_1.Kind.STRING) {
            return exports.filters.PhoneNumber(ast.value).data;
        }
        return null;
    },
});
// Mapping between GraphQL types and filter functions
exports.graphqlTypeToFilter = {
    'String': 'String',
    'Int': 'Int',
    'Float': 'Float',
    'Boolean': 'Boolean',
    'ID': 'ID',
    'Email': 'Email',
    'Date': 'Date',
    'PhoneNumber': 'PhoneNumber'
};
