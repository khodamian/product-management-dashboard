
export const compareValues = (actualValue, filterValue, operator = 'contains',) => {
    switch (operator) {
        case 'equals':
            if (typeof actualValue === 'string' && typeof filterValue === 'string') {
                return actualValue.toLowerCase() === filterValue.toLowerCase();
            }

            return actualValue === filterValue;

        case 'greaterThan':
            return actualValue > filterValue;

        case 'lessThan':
            return actualValue < filterValue;

        case 'contains':
            return String(actualValue ?? '')
                .toLowerCase()
                .includes(String(filterValue ?? '').toLowerCase());

        default:
            return false;
    }
};
