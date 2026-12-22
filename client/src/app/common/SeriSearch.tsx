import React, { useState, useMemo } from "react";
import TextField from "@mui/material/TextField";
import Autocomplete, { AutocompleteProps } from "@mui/material/Autocomplete";
import { debounce } from "lodash";
import { ISeriExposedDetail } from "../../api/data";
import { fetcher } from "../../api";
import { useTranslation } from "react-i18next";
import { Divider } from "@mui/material";

interface IProps
  extends Omit<
    AutocompleteProps<ISeriExposedDetail, boolean, boolean, boolean>,
    "renderInput" | "options" | "onChange"
  > {
  onChange?: (value: ISeriExposedDetail | null) => void;
}

const SeriSearch = React.forwardRef<HTMLDivElement, IProps>((props, ref) => {
  const { t } = useTranslation();

  const [options, setOptions] = useState<ISeriExposedDetail[]>([]);
  const [inputValue, setInputValue] = useState("");
  const [value, setValue] = useState<ISeriExposedDetail | null>(null);
  const { onChange, ...rest } = props;
  const [loading, setLoading] = useState<boolean>(false);

  // Debounced API call
  const fetchOptions = useMemo(
    () =>
      debounce(
        async (
          query: string,
          setOptions: React.Dispatch<React.SetStateAction<ISeriExposedDetail[]>>
        ) => {
          try {
            setLoading(true);
            const series = await fetcher.searchSeri(query, {
              loading: {
                enabled: false,
              },
            });
            setOptions(series);
          } catch (error) {
            setOptions([]);
          } finally {
            setLoading(false);
          }
        },
        300
      ),
    []
  );

  // Handle input change
  const handleInputChange = (_event: React.ChangeEvent<any>, value: string) => {
    setInputValue(value);
    fetchOptions(value, setOptions);
  };

  const onSelectedSeriChanged = (
    _event: React.SyntheticEvent<Element, Event>,
    value: any
  ) => {
    onChange && onChange(value);
    setInputValue("");
    setValue(null);
  };

  return (
    <Autocomplete
      size="small"
      {...rest}
      options={options}
      getOptionLabel={(option) =>
        typeof option === "string" ? option : option.value
      }
      isOptionEqualToValue={(option, value) => {
        return option._id === value._id;
      }}
      onInputChange={handleInputChange}
      onChange={onSelectedSeriChanged}
      onOpen={() => {
        fetchOptions("", setOptions);
      }}
      inputValue={inputValue}
      value={value}
      renderInput={(params) => (
        <TextField
          {...params}
          placeholder={t("common.component.seri-search.search")}
          variant="outlined"
          inputRef={ref}
        />
      )}
      renderOption={(props, option, { index }) => (
        <>
          <li {...props} key={option._id}>
            <div>
              <strong>{option.value}</strong>
              <div style={{ fontSize: "0.8rem", color: "gray" }}>
                {option.unit}
              </div>
            </div>
          </li>
          {index < options.length - 1 && <Divider />}{" "}
        </>
      )}
      loading={loading}
    />
  );
});

export default SeriSearch;
